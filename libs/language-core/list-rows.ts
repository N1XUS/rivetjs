// List mistakes TypeScript accepts (language service, warnings; type-aware):
// - RV1020: `{users().map((u) => <li>…</li>)}` over a signal. The whole expression re-runs on every change, so every row is
//   rebuilt (focus, scroll and input state are lost) and `key` is an ordinary attribute. `<For each={users()} by={…}>` moves
//   and updates rows in place.
// - RV1021: `u.name` where `u` is the row accessor of `<For>{(u) => …}</For>`. `u` is a function: `.name` and `.length` are
//   the function's own properties, so TypeScript sees a valid read and the page shows an empty or wrong value.
import type TS from "typescript";
import type { CheckDiagnostic } from "./compiler.ts";
import { addNamedImport, type CodeFix, type TextEdit } from "./fixes.ts";
import { isSignal } from "./self-write.ts";

export const SIGNAL_MAP_CODE = "RV1020";
export const ROW_ACCESSOR_CODE = "RV1021";

const FOR_MODULES = ["@rivetjs/runtime/dom", "@rivetjs/runtime/server"];

/** The emitted messages. */
export const signalMapMessage = (list: string): string =>
  `\`${list}.map(…)\` rebuilds every row whenever the list changes, and \`key\` is not a list key here. Render it with \`<For each={${list}} by={(item) => item.id}>\`: rows move and update in place`;
export const rowAccessorMessage = (row: string, property: string): string =>
  `\`${row}\` is a row accessor, a function: \`${row}.${property}\` reads the function's own \`${property}\`. Call it first: \`${row}().${property}\``;

const isJsx = (ts: typeof TS, node: TS.Node): boolean => ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node) || ts.isJsxFragment(node);

function unwrap(ts: typeof TS, node: TS.Expression): TS.Expression {
  while (ts.isParenthesizedExpression(node)) node = node.expression;
  return node;
}

/** The value an inline callback returns when that is one JSX expression: a concise body or the only `return`. */
function returnedJsx(ts: typeof TS, fn: TS.Expression | undefined): TS.Expression | undefined {
  if (!fn || !(ts.isArrowFunction(fn) || ts.isFunctionExpression(fn))) return undefined;
  if (!ts.isBlock(fn.body)) {
    const value = unwrap(ts, fn.body);
    return isJsx(ts, value) ? value : undefined;
  }
  const last = fn.body.statements.at(-1);
  if (!last || !ts.isReturnStatement(last) || !last.expression) return undefined;
  const value = unwrap(ts, last.expression);
  return isJsx(ts, value) ? value : undefined;
}

/** `signal().map(callback returning JSX)`: the call, when it is one. */
function signalMap(ts: typeof TS, node: TS.Node): { call: TS.CallExpression; list: TS.CallExpression } | undefined {
  if (!ts.isCallExpression(node) || !ts.isPropertyAccessExpression(node.expression) || node.expression.name.text !== "map") return undefined;
  const list = unwrap(ts, node.expression.expression);
  if (!ts.isCallExpression(list) || list.arguments.length || !returnedJsx(ts, node.arguments[0])) return undefined;
  return { call: node, list };
}

/** The local names `For` has in this file. */
function forNames(ts: typeof TS, file: TS.SourceFile): Set<string> {
  const names = new Set<string>();
  for (const statement of file.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier) || !FOR_MODULES.includes(statement.moduleSpecifier.text)) continue;
    const bindings = statement.importClause?.namedBindings;
    if (!bindings || !ts.isNamedImports(bindings)) continue;
    for (const element of bindings.elements) if ((element.propertyName ?? element.name).text === "For") names.add(element.name.text);
  }
  return names;
}

function diagnostic(file: TS.SourceFile, node: TS.Node, code: string, message: string): CheckDiagnostic {
  const start = node.getStart(file);
  const { line, character } = file.getLineAndCharacterOfPosition(start);
  return { code, severity: "warning", message, filename: file.fileName, start, end: node.end, line: line + 1, column: character + 1, targets: [] };
}

/** RV1020 / RV1021 of a file, in source order. */
export function listRows(ts: typeof TS, file: TS.SourceFile, checker: TS.TypeChecker): CheckDiagnostic[] {
  const maps = /\)\s*\.map\s*\(/.test(file.text);
  const rows = forNames(ts, file);
  if (!maps && !rows.size) return [];
  const out: CheckDiagnostic[] = [];

  const accessorReads = (fn: TS.ArrowFunction | TS.FunctionExpression): void => {
    // Both parameters are accessors: the row and its index.
    const accessors = new Map<TS.Symbol, string>();
    for (const parameter of fn.parameters) {
      const symbol = ts.isIdentifier(parameter.name) && checker.getSymbolAtLocation(parameter.name);
      if (symbol) accessors.set(symbol, symbol.name);
    }
    const visit = (node: TS.Node): void => {
      if (ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.expression) && ts.isIdentifier(node.name)) {
        const symbol = checker.getSymbolAtLocation(node.expression);
        const row = symbol && accessors.get(symbol);
        // `row.call(…)` / `row.bind(…)` / `row.apply(…)` mean the function.
        if (row && !["call", "bind", "apply"].includes(node.name.text))
          out.push(diagnostic(file, node, ROW_ACCESSOR_CODE, rowAccessorMessage(row, node.name.text)));
      }
      ts.forEachChild(node, visit);
    };
    visit(fn.body);
  };

  const visit = (node: TS.Node): void => {
    const found = maps ? signalMap(ts, node) : undefined;
    if (found && ts.findAncestor(node.parent, (n) => (ts.isFunctionLike(n) ? "quit" : ts.isJsxExpression(n))) && isSignal(ts, checker, found.list.expression))
      out.push(diagnostic(file, node, SIGNAL_MAP_CODE, signalMapMessage(found.list.getText(file))));
    if (ts.isJsxElement(node) && ts.isIdentifier(node.openingElement.tagName) && rows.has(node.openingElement.tagName.text))
      for (const child of node.children) {
        const fn = ts.isJsxExpression(child) && child.expression ? unwrap(ts, child.expression) : undefined;
        if (fn && (ts.isArrowFunction(fn) || ts.isFunctionExpression(fn))) accessorReads(fn);
      }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return out.sort((a, b) => a.start - b.start);
}

/** RV1021 quick fix `rivetCallAccessor`: `u.name` → `u().name`. */
export function rowAccessorFix(ts: typeof TS, file: TS.SourceFile, node: TS.Node): CodeFix[] {
  const read = ts.findAncestor(node, ts.isPropertyAccessExpression);
  if (!read || !ts.isIdentifier(read.expression)) return [];
  const row = read.expression.text;
  return [
    {
      fixName: "rivetCallAccessor",
      description: `Read the row: ${row}().${read.name.getText(file)}`,
      edits: [{ start: read.expression.end, end: read.expression.end, newText: "()" }],
    },
  ];
}

/** RV1020 quick fix `rivetFor`: `list().map((u) => <li key={u.id}>{u.name}</li>)` → `<For each={list()} by={(u) => u.id}>…`.
 * Only for the shape it can rewrite exactly: one identifier parameter, a concise JSX element with a `key`. */
export function signalMapFix(ts: typeof TS, file: TS.SourceFile, node: TS.Node): CodeFix[] {
  const found = signalMap(ts, node) ?? signalMap(ts, ts.findAncestor(node, (n) => !!signalMap(ts, n)) ?? node);
  const fn = found?.call.arguments[0];
  if (!found || found.call.arguments.length !== 1 || !fn || !ts.isArrowFunction(fn) || ts.isBlock(fn.body) || fn.parameters.length !== 1) return [];
  // The call is the whole `{…}` child: JSX can take its place.
  const holder = found.call.parent;
  if (!ts.isJsxExpression(holder) || !(ts.isJsxElement(holder.parent) || ts.isJsxFragment(holder.parent))) return [];
  const parameter = fn.parameters[0]!;
  if (!ts.isIdentifier(parameter.name) || parameter.initializer || parameter.dotDotDotToken) return [];
  const name = parameter.name.text;
  const body = unwrap(ts, fn.body);
  const attributes = ts.isJsxElement(body) ? body.openingElement.attributes : ts.isJsxSelfClosingElement(body) ? body.attributes : undefined;
  const key = attributes?.properties.find((p): p is TS.JsxAttribute => ts.isJsxAttribute(p) && ts.isIdentifier(p.name) && p.name.text === "key");
  const by = key?.initializer && ts.isJsxExpression(key.initializer) ? key.initializer.expression : undefined;
  if (!key || !by) return [];
  const edits: TextEdit[] = [];
  let ambiguous = false;
  const visit = (n: TS.Node): void => {
    if (n === key) return;
    if (ts.isIdentifier(n) && n.text === name) {
      const parent = n.parent;
      if ((ts.isPropertyAccessExpression(parent) && parent.name === n) || (ts.isPropertyAssignment(parent) && parent.name === n) || ts.isJsxAttribute(parent))
        return;
      // Redeclared, or used as a tag / shorthand: leave the rewrite to the author.
      if (
        ts.isParameter(parent) ||
        ts.isBindingElement(parent) ||
        ts.isVariableDeclaration(parent) ||
        ts.isShorthandPropertyAssignment(parent) ||
        ts.isJsxOpeningLikeElement(parent)
      )
        ambiguous = true;
      else edits.push({ start: n.end, end: n.end, newText: "()" });
      return;
    }
    ts.forEachChild(n, visit);
  };
  visit(body);
  if (ambiguous) return [];
  const list = found.list.getText(file);
  return [
    {
      fixName: "rivetFor",
      description: `Render the list with <For each={${list}} by={…}>`,
      edits: [
        ...addNamedImport(ts, file, "@rivetjs/runtime/dom", "For"),
        { start: holder.getStart(file), end: body.getStart(file), newText: `<For each={${list}} by={(${name}) => ${by.getText(file)}}>{(${name}) => ` },
        { start: key.getFullStart(), end: key.end, newText: "" },
        ...edits,
        { start: body.end, end: holder.end, newText: "}</For>" },
      ],
    },
  ];
}
