//! Live destructured props (spec `docs/design/specs/2026-10-07-live-props-design.md` §4.1). Props are getters: a
//! destructuring pattern would read each of them once and freeze the component. On the DOM target every read of a
//! destructured prop becomes a read of the props object, so `{ count }` is as live as `props.count`:
//!
//! - the pattern parameter of a module-level component that renders JSX → `__props`; a top-level `const { … } = P` in its
//!   body, `P` being the props parameter, its rest object or a `mergeProps` / `splitProps` / `contextProps` result → gone;
//! - `x` → `__props.x` (`{ a: b }`, `{ "aria-label": label }`, `{ user: { name } }` follow the path);
//! - `x = default` → `_propOr(__props.x, literal)` / `_propElse(__props.x, () => default)`: one read of the prop per use.
//!   A default that creates something (object, array, function, call) is created once per instance (`_propOnce`);
//! - `...rest` → `_restProps(__props, ["x", …])`; a prop used as a JSX tag keeps its binding, read once.
//!
//! The rewrite is a source pass before the DOM compile (`run`): everything downstream sees ordinary member reads. The
//! server renders once and keeps the pattern (positional list twins need it), so markup and markers do not change.
//! `diagnose` (both targets and `check`) reports what cannot stay live: RV1018 writes, RV1019 patterns.

use oxc_allocator::Allocator;
use oxc_ast::{AstKind, ast::*};
use oxc_parser::{ParseOptions, Parser};
use oxc_semantic::{NodeId, SemanticBuilder, SymbolId};
use oxc_span::{GetSpan, Span};
use rustc_hash::{FxHashMap, FxHashSet};

use super::Diags;
use crate::ir::quote;
use crate::map;
use crate::slots;
use crate::tree::Tree;

/// Local names of the `@rivetjs/runtime/props` helpers in rewritten source.
const OR: &str = "__rivetPropOr";
const ELSE: &str = "__rivetPropElse";
const ONCE: &str = "__rivetPropOnce";
const REST: &str = "__rivetPropRest";

/// Calls whose result forwards the props passed to them.
const FORWARDS: &[&str] = &["mergeProps", "splitProps", "contextProps"];

/// A read of a defaulted prop (`handlers.rs`: a member read, not a call that would freeze a handler).
pub(super) fn is_prop_read(callee: &Expression) -> bool {
    matches!(callee, Expression::Identifier(id) if id.name == OR || id.name == ELSE)
}

/// Rewritten source and, with maps on, where its text comes from.
pub struct Rewritten {
    pub text: String,
    pub segments: Vec<map::Segment>,
}

/// The browser source of a module with destructured component props; None when nothing changes.
pub fn run(source: &str, filename: &str, mapping: bool) -> Option<Rewritten> {
    if !may_destructure(source) {
        return None;
    }
    let allocator = Allocator::default();
    let parsed = Parser::new(&allocator, source, crate::source_type::of(filename))
        .with_options(ParseOptions { preserve_parens: true, ..ParseOptions::default() })
        .parse();
    if parsed.panicked || !parsed.errors.is_empty() {
        return None;
    }
    let program = allocator.alloc(parsed.program);
    let semantic = SemanticBuilder::new().with_check_syntax_error(false).build(program).semantic;
    let tree = Tree::new(source, program, semantic);
    let mut pass = Pass::new(&tree, mapping && !source.contains(map::MARK));
    pass.analyze();
    if !pass.errors.is_empty() || pass.patterns.is_empty() {
        return None;
    }
    let text = pass.apply();
    let (text, segments) = if pass.mapping { map::extract(&text) } else { (text, Vec::new()) };
    Some(Rewritten { text, segments })
}

/// RV1018 / RV1019 of a module (its original source).
pub(super) fn diagnose<'a>(tree: &Tree<'a>, diags: &mut Diags<'_, 'a>) {
    if !may_destructure(tree.src) {
        return;
    }
    let mut pass = Pass::new(tree, false);
    pass.analyze();
    pass.errors.sort_by_key(|(_, node)| tree.start(*node));
    for (message, node) in pass.errors {
        diags.add(message, Some(node));
    }
}

/// A `{` right after `(`, `const`, `let` or `var`: cheap test before a parse.
fn may_destructure(source: &str) -> bool {
    source.match_indices('{').any(|(at, _)| {
        let before = source[..at].trim_end();
        before.ends_with('(') || before.ends_with("const")
    })
}

struct DefaultValue<'a> {
    value: &'a Expression<'a>,
    /// Local holding the once-created default.
    once: Option<String>,
}

struct Bound {
    symbol: SymbolId,
    name: String,
    /// The prop's member read (`__props.a`), before its default and nested keys.
    base: String,
    default: Option<usize>,
    /// Nested keys after it (`.b.c`).
    tail: String,
    /// Also needed under its own name (a JSX tag).
    keep: bool,
}

/// One rewritten pattern: a parameter or a body declarator.
struct Pattern {
    span: Span,
    /// The props object's name in reads.
    object: String,
    /// `alias = object` to declare first (the name is shadowed where props are read).
    alias: Option<String>,
    /// Bindings of this pattern (indexes into `bounds`).
    bounds: std::ops::Range<usize>,
    defaults: std::ops::Range<usize>,
    rest: Option<(String, Vec<String>)>,
    /// Parameter: where extra parameters go. Declarator: its declaration (span, declarator count).
    place: Place,
}

enum Place {
    Parameter(u32),
    Declarator(Span, usize),
}

struct Pass<'t, 'a> {
    tree: &'t Tree<'a>,
    mapping: bool,
    props: String,
    bounds: Vec<Bound>,
    by_symbol: FxHashMap<SymbolId, usize>,
    defaults: Vec<DefaultValue<'a>>,
    patterns: Vec<Pattern>,
    /// Source span → replacement kind (reads of bound props), sorted before rendering.
    reads: Vec<(Span, usize, Read)>,
    errors: Vec<(String, NodeId)>,
    helpers: std::cell::RefCell<std::collections::BTreeSet<&'static str>>,
}

#[derive(Clone, Copy, PartialEq)]
enum Read {
    Value,
    /// `{ x }` in an object literal → `{ x: … }`.
    Shorthand,
    /// `new X()`: a call must be parenthesized.
    New,
}

impl<'t, 'a> Pass<'t, 'a> {
    fn new(tree: &'t Tree<'a>, mapping: bool) -> Self {
        let mut props = "__props".to_string();
        while tree.src.contains(props.as_str()) {
            props.push('_');
        }
        Pass {
            tree,
            mapping,
            props,
            bounds: Vec::new(),
            by_symbol: FxHashMap::default(),
            defaults: Vec::new(),
            patterns: Vec::new(),
            reads: Vec::new(),
            errors: Vec::new(),
            helpers: Default::default(),
        }
    }

    fn analyze(&mut self) {
        for (_, function) in crate::resume::derived::module_components(self.tree) {
            if self.renders(function) {
                self.component(function);
            }
        }
        for index in 0..self.bounds.len() {
            self.references(index);
        }
    }

    fn renders(&self, function: NodeId) -> bool {
        let mut jsx = false;
        self.tree.walk(function, &mut |id| {
            jsx |= matches!(self.tree.kind(id), AstKind::JSXElement(_) | AstKind::JSXFragment(_));
            !jsx
        });
        jsx
    }

    fn component(&mut self, function: NodeId) {
        let tree = self.tree;
        let (params, body) = match tree.kind(function) {
            AstKind::Function(f) if !f.generator => (&f.params, f.body.as_deref()),
            AstKind::ArrowFunctionExpression(a) => (&a.params, (!a.expression).then_some(&*a.body)),
            _ => return,
        };
        if params.rest.is_some() || params.items.len() != 1 {
            return;
        }
        let parameter = &params.items[0];
        let pattern = match &parameter.pattern.kind {
            BindingPatternKind::AssignmentPattern(a) => &a.left,
            _ => &parameter.pattern,
        };
        // Symbols that hold props: the parameter, a rest object, forwarded props.
        let mut holders: FxHashSet<SymbolId> = FxHashSet::default();
        match &pattern.kind {
            BindingPatternKind::BindingIdentifier(id) => holders.extend(id.symbol_id.get()),
            BindingPatternKind::ObjectPattern(o) => {
                if self.slots_need_pattern(function, o) {
                    return;
                }
                let end = [parameter.span.end, parameter.pattern.span().end, annotation_end(&parameter.pattern), annotation_end(pattern)];
                let place = Place::Parameter(end.into_iter().max().unwrap_or(parameter.span.end));
                let object = self.props.clone();
                self.pattern(o, pattern_span(o, pattern), object, None, place);
                if let Some(rest) = &o.rest {
                    if let BindingPatternKind::BindingIdentifier(id) = &rest.argument.kind {
                        holders.extend(id.symbol_id.get());
                    }
                }
            }
            _ => return,
        }
        let Some(body) = body else { return };
        for statement in &body.statements {
            let Statement::VariableDeclaration(declaration) = statement else { continue };
            if declaration.kind != VariableDeclarationKind::Const {
                continue;
            }
            for declarator in &declaration.declarations {
                let Some(init) = &declarator.init else { continue };
                match &declarator.id.kind {
                    BindingPatternKind::BindingIdentifier(id) if self.forwards(init, &holders).is_some() => holders.extend(id.symbol_id.get()),
                    BindingPatternKind::ArrayPattern(list) if self.forwards(init, &holders) == Some("splitProps") => {
                        for element in list.elements.iter().flatten() {
                            if let BindingPatternKind::BindingIdentifier(id) = &element.kind {
                                holders.extend(id.symbol_id.get());
                            }
                        }
                    }
                    BindingPatternKind::ObjectPattern(o) => {
                        let Expression::Identifier(from) = init else { continue };
                        let Some(holder) = tree.symbol_of_ref(from).filter(|s| holders.contains(s)) else { continue };
                        let place = Place::Declarator(declaration.span, declaration.declarations.len());
                        let name = from.name.to_string();
                        // The object's name means something else in a nested scope: read through a name of our own.
                        let (object, alias) = if self.shadowed(function, &name, holder) {
                            let alias = format!("{}{}", self.props, self.patterns.len());
                            (alias.clone(), Some(format!("{alias} = {name}")))
                        } else {
                            (name, None)
                        };
                        self.pattern(o, declarator.span, object, alias, place);
                        if let Some(rest) = &o.rest {
                            if let BindingPatternKind::BindingIdentifier(id) = &rest.argument.kind {
                                holders.extend(id.symbol_id.get());
                            }
                        }
                    }
                    _ => {}
                }
            }
        }
    }

    /// The helper's name when `init` is a call of one that forwards a props object passed to it.
    fn forwards(&self, init: &Expression<'a>, holders: &FxHashSet<SymbolId>) -> Option<&'static str> {
        let Expression::CallExpression(call) = init else { return None };
        let Expression::Identifier(callee) = &call.callee else { return None };
        let helper = FORWARDS.iter().find(|name| callee.name == **name)?;
        let passes = call.arguments.iter().any(|argument| {
            matches!(argument.as_expression(), Some(Expression::Identifier(id)) if self.tree.symbol_of_ref(id).is_some_and(|s| holders.contains(&s)))
        });
        passes.then_some(*helper)
    }

    fn shadowed(&self, function: NodeId, name: &str, symbol: SymbolId) -> bool {
        let mut found = false;
        self.tree.walk(function, &mut |id| {
            if let AstKind::BindingIdentifier(b) = self.tree.kind(id) {
                found |= b.name == name && b.symbol_id.get() != Some(symbol);
            }
            !found
        });
        found
    }

    /// `<slot>` resolves its prop through the parameter: a missing name is reported against the pattern, and a default
    /// applies only while the pattern stands. Such a component keeps its pattern.
    fn slots_need_pattern(&self, function: NodeId, o: &ObjectPattern<'a>) -> bool {
        let tree = self.tree;
        let defaulted: Vec<&str> = o
            .properties
            .iter()
            .filter_map(|p| match &p.value.kind {
                BindingPatternKind::AssignmentPattern(a) => match &a.left.kind {
                    BindingPatternKind::BindingIdentifier(id) => Some(id.name.as_str()),
                    _ => None,
                },
                _ => None,
            })
            .collect();
        let mut needed = false;
        tree.walk(function, &mut |id| {
            if let AstKind::JSXElement(el) = tree.kind(id) {
                if slots::is_slot(tree, Some(id), el) {
                    needed |= slots::slot_ref(tree, id, el).map_or(true, |slot| defaulted.contains(&slot.text.as_str()));
                }
            }
            !needed
        });
        needed
    }

    fn pattern(&mut self, o: &'a ObjectPattern<'a>, span: Span, object: String, alias: Option<String>, place: Place) {
        let (bounds, defaults) = (self.bounds.len(), self.defaults.len());
        let mut keys = Vec::new();
        for property in &o.properties {
            let Some((key, member)) = self.key(property) else { continue };
            keys.push(key);
            let base = format!("{object}{member}");
            match &property.value.kind {
                BindingPatternKind::AssignmentPattern(a) => {
                    let index = self.defaults.len();
                    let once = creates(&a.right).then(|| format!("{}Default{index}", self.props));
                    self.defaults.push(DefaultValue { value: &a.right, once });
                    self.bind(&a.left, &base, Some(index), "");
                }
                _ => self.bind(&property.value, &base, None, ""),
            }
        }
        let rest = o.rest.as_ref().and_then(|rest| match &rest.argument.kind {
            BindingPatternKind::BindingIdentifier(id) => {
                if let Some(symbol) = id.symbol_id.get() {
                    self.rest_writes(symbol, &id.name);
                }
                Some((id.name.to_string(), keys))
            }
            _ => None,
        });
        self.patterns.push(Pattern {
            span,
            object,
            alias,
            bounds: bounds..self.bounds.len(),
            defaults: defaults..self.defaults.len(),
            rest,
            place,
        });
    }

    /// The property's quoted key and its member access text.
    fn key(&mut self, property: &BindingProperty<'a>) -> Option<(String, String)> {
        let name = match &property.key {
            PropertyKey::StaticIdentifier(key) => key.name.to_string(),
            PropertyKey::StringLiteral(key) => key.value.to_string(),
            PropertyKey::NumericLiteral(key) if !property.computed => key.value.to_string(),
            key => {
                let node = key.as_expression().and_then(|e| self.tree.expr_id(e));
                self.unsupported("a computed key", "read it with `props[key]`", node);
                return None;
            }
        };
        let identifier = matches!(property.key, PropertyKey::StaticIdentifier(_));
        let member = if identifier { format!(".{name}") } else { format!("[{}]", quote(&name)) };
        Some((quote(&name), member))
    }

    fn bind(&mut self, pattern: &'a BindingPattern<'a>, base: &str, default: Option<usize>, tail: &str) {
        match &pattern.kind {
            BindingPatternKind::BindingIdentifier(id) => {
                let Some(symbol) = id.symbol_id.get() else { return };
                self.by_symbol.insert(symbol, self.bounds.len());
                self.bounds.push(Bound { symbol, name: id.name.to_string(), base: base.into(), default, tail: tail.into(), keep: false });
            }
            BindingPatternKind::ObjectPattern(o) => {
                for property in &o.properties {
                    let Some((_, member)) = self.key(property) else { continue };
                    self.bind(&property.value, base, default, &format!("{tail}{member}"));
                }
                if o.rest.is_some() {
                    self.unsupported("a nested rest", "read the object's members instead", self.tree.id_of(&**o));
                }
            }
            BindingPatternKind::ArrayPattern(list) => {
                self.unsupported("an array pattern", "read its items instead (`pair[0]`)", self.tree.id_of(&**list));
            }
            BindingPatternKind::AssignmentPattern(a) => {
                self.unsupported("a default inside a nested pattern", "use `mergeProps`, or `??` where the value is read", self.tree.id_of(&**a));
            }
        }
    }

    /// `rest.x = v`, `rest.x++`, `delete rest.x`: the rest object is a live view of the props, a write to it is lost.
    fn rest_writes(&mut self, symbol: SymbolId, name: &str) {
        let tree = self.tree;
        for reference in tree.sem.scoping().get_resolved_references(symbol) {
            let object = self.outermost(reference.node_id());
            let Some(member) = tree.parent(object) else { continue };
            let of_object = match tree.kind(member) {
                AstKind::StaticMemberExpression(m) => m.object.span() == tree.span(object),
                AstKind::ComputedMemberExpression(m) => m.object.span() == tree.span(object),
                _ => false,
            };
            if !of_object {
                continue;
            }
            let target = self.outermost(member);
            let written = match tree.parent_kind(target) {
                Some(AstKind::AssignmentExpression(a)) => a.left.span() == tree.span(target),
                Some(AstKind::UpdateExpression(_)) => true,
                Some(AstKind::UnaryExpression(u)) => u.operator == UnaryOperator::Delete,
                _ => false,
            };
            if written {
                self.errors.push((format!("`{name}` is a prop: props are read-only; build the changed object with `mergeProps` or `splitProps`"), member));
            }
        }
    }

    /// The node with its parentheses and TypeScript casts (`(rest as any)`, `rest!`).
    fn outermost(&self, mut node: NodeId) -> NodeId {
        while let Some(parent) = self.tree.parent(node) {
            match self.tree.kind(parent) {
                AstKind::ParenthesizedExpression(_)
                | AstKind::TSAsExpression(_)
                | AstKind::TSSatisfiesExpression(_)
                | AstKind::TSNonNullExpression(_)
                | AstKind::TSTypeAssertion(_) => node = parent,
                _ => break,
            }
        }
        node
    }

    fn unsupported(&mut self, what: &str, instead: &str, node: Option<NodeId>) {
        let node = node.unwrap_or_else(|| self.tree.root());
        self.errors.push((format!("Unsupported props pattern: {what} cannot stay live; {instead}"), node));
    }

    fn references(&mut self, index: usize) {
        let tree = self.tree;
        let scoping = tree.sem.scoping();
        for reference in scoping.get_resolved_references(self.bounds[index].symbol) {
            let node = reference.node_id();
            if reference.flags().is_write() {
                let name = &self.bounds[index].name;
                self.errors.push((format!("`{name}` is a prop: props are read-only; keep a changing copy in a signal, `const local = signal({name})`"), node));
                continue;
            }
            if !reference.flags().is_value() {
                continue;
            }
            let read = match tree.raw_parent(node).map(|parent| tree.kind(parent)) {
                Some(AstKind::JSXOpeningElement(_) | AstKind::JSXClosingElement(_) | AstKind::JSXMemberExpression(_)) => {
                    self.bounds[index].keep = true;
                    continue;
                }
                Some(AstKind::TSTypeQuery(_) | AstKind::TSQualifiedName(_)) => continue,
                Some(AstKind::ObjectProperty(p)) if p.shorthand => Read::Shorthand,
                Some(AstKind::NewExpression(_)) => Read::New,
                _ => Read::Value,
            };
            self.reads.push((tree.span(node), index, read));
        }
    }

    fn apply(&mut self) -> String {
        self.reads.sort_by_key(|(span, ..)| span.start);
        let mut edits: Vec<(Span, String)> = Vec::new();
        for pattern in &self.patterns {
            let mut locals: Vec<String> = pattern.alias.iter().cloned().collect();
            for default in &self.defaults[pattern.defaults.clone()] {
                if let Some(once) = &default.once {
                    self.helpers.borrow_mut().insert(ONCE);
                    locals.push(format!("{once} = {ONCE}(() => ({}))", self.text(default.value.span(), 0)));
                }
            }
            for bound in pattern.bounds.clone().filter(|&b| self.bounds[b].keep) {
                locals.push(format!("{} = {}", self.bounds[bound].name, self.read(bound, 0)));
            }
            if let Some((name, keys)) = &pattern.rest {
                self.helpers.borrow_mut().insert(REST);
                locals.push(format!("{name} = {REST}({}, [{}])", pattern.object, keys.join(", ")));
            }
            match pattern.place {
                Place::Parameter(end) => {
                    edits.push((pattern.span, pattern.object.clone()));
                    if !locals.is_empty() {
                        edits.push((Span::new(end, end), format!(", {}", locals.join(", "))));
                    }
                }
                // The only declarator, nothing left to declare: the statement goes.
                Place::Declarator(statement, 1) if locals.is_empty() => edits.push((statement, ";".into())),
                Place::Declarator(..) if locals.is_empty() => edits.push((pattern.span, format!("{}None{} = 0", self.props, pattern.span.start))),
                Place::Declarator(..) => edits.push((pattern.span, locals.join(", "))),
            }
        }
        for (span, index, read) in &self.reads {
            // Reads inside a rewritten pattern (defaults) were rendered with it.
            if self.patterns.iter().any(|p| p.span.start <= span.start && span.end <= p.span.end) {
                continue;
            }
            edits.push((*span, self.replacement(*index, *read, 0)));
        }
        edits.sort_by_key(|(span, _)| (span.start, span.end));
        let mut out = String::with_capacity(self.tree.src.len() + 256);
        let mut pos = 0;
        for (span, text) in edits {
            self.copy(&mut out, Span::new(pos, span.start));
            if self.mapping {
                map::mark(&mut out, span.start, 0);
            }
            out.push_str(&text);
            pos = span.end;
        }
        self.copy(&mut out, Span::new(pos, self.tree.src.len() as u32));
        let helpers: Vec<String> = self
            .helpers
            .borrow()
            .iter()
            .map(|local| {
                let export = match *local {
                    OR => "_propOr",
                    ELSE => "_propElse",
                    ONCE => "_propOnce",
                    _ => "_restProps",
                };
                format!("{export} as {local}")
            })
            .collect();
        // Last, so nothing before it moves (imports hoist; a hashbang or directive stays first).
        if !helpers.is_empty() {
            out.push_str(&format!("\nimport {{ {} }} from \"@rivetjs/runtime/props\";\n", helpers.join(", ")));
        }
        out
    }

    fn copy(&self, out: &mut String, span: Span) {
        if span.start >= span.end {
            return;
        }
        if self.mapping {
            map::mark(out, span.start, span.end - span.start);
        }
        out.push_str(self.tree.text_of(span));
    }

    fn replacement(&self, index: usize, read: Read, depth: u32) -> String {
        let value = self.read(index, depth);
        match read {
            Read::Value => value,
            Read::Shorthand => format!("{}: {value}", self.bounds[index].name),
            Read::New => format!("({value})"),
        }
    }

    /// The live read of a bound prop.
    fn read(&self, index: usize, depth: u32) -> String {
        let bound = &self.bounds[index];
        // `{ a = b, b = a }` never evaluated either; stop at the plain read.
        let Some(default) = bound.default.map(|d| &self.defaults[d]).filter(|_| depth < 8) else {
            return format!("{}{}", bound.base, bound.tail);
        };
        let value = if let Some(once) = &default.once {
            self.helpers.borrow_mut().insert(ELSE);
            format!("{ELSE}({}, {once})", bound.base)
        } else if literal(default.value) {
            self.helpers.borrow_mut().insert(OR);
            format!("{OR}({}, {})", bound.base, self.text(default.value.span(), depth + 1))
        } else {
            self.helpers.borrow_mut().insert(ELSE);
            format!("{ELSE}({}, () => ({}))", bound.base, self.text(default.value.span(), depth + 1))
        };
        format!("{value}{}", bound.tail)
    }

    /// Source text of a default with the props it reads replaced.
    fn text(&self, span: Span, depth: u32) -> String {
        let mut out = String::new();
        let mut pos = span.start;
        for (read, index, kind) in &self.reads {
            if read.start < pos || read.end > span.end {
                continue;
            }
            self.copy(&mut out, Span::new(pos, read.start));
            out.push_str(&self.replacement(*index, *kind, depth));
            pos = read.end;
        }
        self.copy(&mut out, Span::new(pos, span.end));
        out
    }
}

fn annotation_end(pattern: &BindingPattern<'_>) -> u32 {
    pattern.type_annotation.as_ref().map_or(0, |t| t.span.end)
}

/// The pattern without its type annotation.
fn pattern_span(o: &ObjectPattern<'_>, pattern: &BindingPattern<'_>) -> Span {
    let end = pattern.type_annotation.as_ref().map_or(o.span.end, |t| o.span.end.min(t.span.start));
    Span::new(o.span.start, end)
}

fn literal(e: &Expression<'_>) -> bool {
    match e {
        Expression::BooleanLiteral(_) | Expression::NullLiteral(_) | Expression::NumericLiteral(_) | Expression::StringLiteral(_) | Expression::BigIntLiteral(_) => true,
        Expression::UnaryExpression(u) => literal(&u.argument),
        Expression::TemplateLiteral(t) => t.expressions.is_empty(),
        Expression::ParenthesizedExpression(p) => literal(&p.expression),
        _ => false,
    }
}

/// Whether evaluating a default twice could give two different things (anything but operators over plain reads).
fn creates(e: &Expression<'_>) -> bool {
    match e {
        Expression::Identifier(_) => false,
        Expression::StaticMemberExpression(m) => creates(&m.object),
        Expression::UnaryExpression(u) => creates(&u.argument),
        Expression::BinaryExpression(b) => creates(&b.left) || creates(&b.right),
        Expression::LogicalExpression(l) => creates(&l.left) || creates(&l.right),
        Expression::ConditionalExpression(c) => creates(&c.test) || creates(&c.consequent) || creates(&c.alternate),
        Expression::TemplateLiteral(t) => t.expressions.iter().any(creates),
        Expression::ParenthesizedExpression(p) => creates(&p.expression),
        Expression::TSAsExpression(t) => creates(&t.expression),
        Expression::TSSatisfiesExpression(t) => creates(&t.expression),
        Expression::TSNonNullExpression(t) => creates(&t.expression),
        _ => !literal(e),
    }
}
