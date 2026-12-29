// What makes a component folder hard to read: node readable.mjs [--summary] <folder…>
// Exit code 1 when something is found; `layout` is only a hint to look at. Rules: skill `rivet-component-architecture`, "Files and comments".
import { readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join, relative } from "node:path";
import ts from "typescript";

const FILE_LINES = 300;
const FUNCTION_LINES = 60;
const COMPONENT_LINES = 90;
const SHARED_VARIABLES = 6;
const HEADER_LINES = 3;
const DOC_WORDS = 5;
const COMPLEXITY = 15;
const PARAMETERS = 4;
const EVENTS = 5;
const KINDS = ["file", "function", "shared", "header", "typedoc", "complex", "ternary", "params", "events", "layout"];
/** Calls that make the browser measure or search: fine once per press, a bottleneck per frame, move or row. */
const LAYOUT_READS = /^(getBoundingClientRect|getClientRects|getComputedStyle|querySelector|querySelectorAll|elementFromPoint|elementsFromPoint)$/;
/** Names of functions that run on every frame or on every move of a finger. */
const HOT_NAMES = /^(on)?(pointer)?(move|frame|tick|draw|paint)$|^(draw|paint)[A-Z]|(Move|Frame|Tick)$/;

const args = process.argv.slice(2);
const isSummary = args.includes("--summary");
const folders = args.filter((arg) => !arg.startsWith("--"));

/** Words of the typedoc of a node, without its tags such as `@default`. */
function docWords(node) {
  const docs = ts.getJSDocCommentsAndTags(node).filter(ts.isJSDoc);
  const text = docs.map((doc) => ts.getTextOfJSDocComment(doc.comment) ?? "").join(" ");
  return text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
}

const isFunctionValue = (node) => !!node && (ts.isArrowFunction(node) || ts.isFunctionExpression(node));

/** An object with a declared type takes the typedocs of that type, and so does one that is handed to a call. */
function hasTypeOfItsOwn(literal) {
  const { parent } = literal;
  return (ts.isVariableDeclaration(parent) && !!parent.type) || ts.isSatisfiesExpression(parent) || ts.isCallExpression(parent) || isInMarkup(literal);
}

function isInMarkup(node) {
  for (let at = node.parent; at && !ts.isFunctionLike(at); at = at.parent) if (ts.isJsxExpression(at)) return true;
  return false;
}

/** The name to report when this node has to have a typedoc, otherwise nothing. */
function documentedName(node, source) {
  const name = node.name?.getText(source);
  if (ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node) || ts.isClassDeclaration(node)) return name;
  if (ts.isFunctionDeclaration(node)) return node.body ? name : undefined;
  if (ts.isVariableDeclaration(node)) return isFunctionValue(node.initializer) ? name : undefined;
  if (ts.isConstructorDeclaration(node)) return "constructor";
  if (ts.isPropertySignature(node) || ts.isMethodSignature(node) || ts.isPropertyDeclaration(node)) {
    const isTag = node.type && ts.isLiteralTypeNode(node.type) && ts.isStringLiteral(node.type.literal);
    // `PromoCode.RootProps` and its siblings only repeat types that have a typedoc where they are declared.
    const isAlias = ts.isTypeAliasDeclaration(node.parent.parent) && /Props$/.test(name);
    return isTag || isAlias ? undefined : `${node.parent.name?.text ?? "type"}.${name}`;
  }
  if (ts.isMethodDeclaration(node) || ts.isGetAccessor(node) || (ts.isPropertyAssignment(node) && isFunctionValue(node.initializer))) {
    return ts.isObjectLiteralExpression(node.parent) && hasTypeOfItsOwn(node.parent) ? undefined : name;
  }
  return undefined;
}

const isLoop = (node) => ts.isIterationStatement(node, false);
const isLogical = (kind) => [ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken].includes(kind);

/** Cognitive complexity: one point per branch, loop or change of `&&` / `||`, one more for every level it is nested in. */
function complexityOf(body) {
  let points = 0;
  const visit = (node, depth) => {
    if (ts.isFunctionLike(node) && node.body) return;
    if (ts.isIfStatement(node)) return visitIf(node, depth, false);
    if (isLoop(node) || ts.isSwitchStatement(node) || ts.isCatchClause(node) || ts.isConditionalExpression(node)) {
      points += 1 + depth;
      ts.forEachChild(node, (child) => visit(child, depth + 1));
      return;
    }
    if (ts.isBinaryExpression(node) && isLogical(node.operatorToken.kind) && node.parent.operatorToken?.kind !== node.operatorToken.kind) points += 1;
    ts.forEachChild(node, (child) => visit(child, depth));
  };
  const visitIf = (node, depth, isElseIf) => {
    points += isElseIf ? 1 : 1 + depth;
    visit(node.expression, depth);
    visit(node.thenStatement, depth + 1);
    if (!node.elseStatement) return;
    if (ts.isIfStatement(node.elseStatement)) return visitIf(node.elseStatement, depth, true);
    points += 1;
    visit(node.elseStatement, depth + 1);
  };
  ts.forEachChild(body, (child) => visit(child, 0));
  return points;
}

/** A handler that reads at a glance: a name, or an arrow with one call in it. */
function isShortHandler(attribute) {
  const value = attribute.initializer?.expression;
  return !isFunctionValue(value) || ts.isCallExpression(value.body);
}

/** `events.click` as a handler: the server then no longer knows at build time which events the element listens to. */
function isMemberHandler(attribute) {
  const value = attribute.initializer?.expression;
  return !!value && ts.isPropertyAccessExpression(value) && !/^(local|props|rest)$/.test(value.expression.getText());
}

/** The loop or the hot function around a layout read, otherwise nothing. */
function hotPlaceOf(node, source) {
  for (let at = node.parent; at; at = at.parent) {
    if (isLoop(at) && node.pos >= at.statement.pos) return "in a loop";
    if (!ts.isFunctionLike(at)) continue;
    const name = at.name?.getText(source) ?? at.parent.name?.getText?.(source) ?? "";
    return HOT_NAMES.test(name) ? `in ${name}()` : undefined;
  }
  return undefined;
}

function checkFile(file) {
  const findings = [];
  const text = readFileSync(file, "utf8");
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const lineOf = (position) => source.getLineAndCharacterOfPosition(position).line + 1;
  /** Lines with code in them: a typedoc or an empty line makes nothing longer. */
  const isCode = text.split("\n").map((line) => !/^\s*($|\/\/|\/?\*)/.test(line));
  const linesOf = (node) => isCode.slice(lineOf(node.getStart(source)) - 1, lineOf(node.end)).filter(Boolean).length;
  const report = (kind, line, what) => findings.push({ kind, at: `${relative(process.cwd(), file)}:${line}`, what });

  const lines = isCode.filter(Boolean).length;
  if (lines > FILE_LINES) report("file", 1, `${lines} lines of code`);

  const header = (ts.getLeadingCommentRanges(text, 0) ?? []).filter((range) => !/^\/\*\*/.test(text.slice(range.pos)));
  const headerLines = header.reduce((sum, range) => sum + lineOf(range.end) - lineOf(range.pos) + 1, 0);
  if (headerLines > HEADER_LINES && !/Copyright|License/i.test(text.slice(0, header.at(-1).end))) report("header", 1, `${headerLines} lines of comment`);

  /** Lines of the functions inside, which are counted for themselves. */
  const nestedLines = (node) => {
    let sum = 0;
    ts.forEachChild(node, function visit(child) {
      if (ts.isFunctionLike(child) && child.body) sum += linesOf(child) - 1;
      else ts.forEachChild(child, visit);
    });
    return sum;
  };

  const visit = (node) => {
    const line = lineOf(node.getStart(source));
    const documented = documentedName(node, source);
    if (documented) {
      const words = docWords(node);
      if (words < DOC_WORDS) report("typedoc", line, `${documented}: ${words ? `${words} words` : "none"}`);
    }
    if (ts.isFunctionLike(node) && node.body) {
      const name = node.name?.getText(source) ?? node.parent.name?.getText?.(source) ?? "(anonymous)";
      const own = linesOf(node) - nestedLines(node.body);
      const limit = file.endsWith(".tsx") && /^[A-Z]/.test(name) ? COMPONENT_LINES : FUNCTION_LINES;
      if (own > limit) report("function", line, `${name}: ${own} lines of its own`);
      const shared = (node.body.statements ?? [])
        .filter((statement) => ts.isVariableStatement(statement) && statement.declarationList.flags & ts.NodeFlags.Let)
        .reduce((sum, statement) => sum + statement.declarationList.declarations.length, 0);
      if (shared > SHARED_VARIABLES) report("shared", line, `${name}: ${shared} let`);
    }
    if (ts.isFunctionLike(node) && node.body) {
      const name = node.name?.getText(source) ?? node.parent.name?.getText?.(source) ?? "(anonymous)";
      const points = complexityOf(node.body);
      if (points > COMPLEXITY) report("complex", line, `${name}: ${points} points`);
      if (node.parameters.length > PARAMETERS) report("params", line, `${name}: ${node.parameters.length} parameters`);
    }
    if (ts.isConditionalExpression(node) && ts.isConditionalExpression(node.parent)) report("ternary", line, "nested ternary");
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const events = node.attributes.properties.filter((it) => ts.isJsxAttribute(it) && /^on[A-Z]/.test(it.name.getText(source)));
      if (/^[a-z]/.test(node.tagName.getText(source))) {
        for (const event of events.filter(isMemberHandler)) report("events", line, `${event.getText(source)}: write an arrow with this call`);
      }
      if (events.length >= EVENTS && !events.every(isShortHandler)) report("events", line, `<${node.tagName.getText(source)}>: ${events.length} events with code in them`);
    }
    if (ts.isCallExpression(node)) {
      const called = (node.expression.name ?? node.expression).getText(source);
      const place = LAYOUT_READS.test(called) && hotPlaceOf(node, source);
      if (place) report("layout", line, `${called} ${place}`);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return findings;
}

let total = 0;
for (const folder of folders) {
  const files = statSync(folder).isFile() ? [folder] : readdirSync(folder, { recursive: true }).map((name) => join(folder, name));
  const findings = files.filter((file) => /\.tsx?$/.test(file)).flatMap(checkFile);
  total += findings.filter(({ kind }) => kind !== "layout").length;
  const count = (kind) => String(findings.filter((finding) => finding.kind === kind).length).padStart(4);
  if (isSummary) console.log(KINDS.map((kind) => `${kind}${count(kind)}`).join("  "), "", basename(folder));
  else for (const { kind, at, what } of findings) console.log(kind.padEnd(9), at, what);
}
console.log(total ? `${total} findings` : "readable: nothing found");
process.exitCode = total ? 1 : 0;
