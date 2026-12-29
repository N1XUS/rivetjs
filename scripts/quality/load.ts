import ts from "typescript";
import { lineOf, nameOf, type Source } from "./sources.ts";

/** What a function asks a reader to keep in the head. */
export interface FunctionLoad {
  /** File, from the root of the repository. */
  readonly path: string;
  /** Line where the function starts. */
  readonly line: number;
  /** Name, with the class or the function around it. */
  readonly name: string;
  /** Cognitive complexity: branches and loops, dearer the deeper they sit. */
  readonly complexity: number;
  /** Lines of the function without the functions inside it. */
  readonly lines: number;
  /** How many arguments a caller has to get right. */
  readonly parameters: number;
  /** Variables that change and are shared with functions inside. */
  readonly shared: number;
  /** Deepest level of branches and loops inside each other. */
  readonly depth: number;
}

/** Size of a class, to find the ones that do several jobs. */
export interface ClassLoad {
  readonly path: string;
  readonly line: number;
  readonly name: string;
  /** Methods, getters and setters together. */
  readonly methods: number;
  /** Fields that the class keeps between calls. */
  readonly fields: number;
  readonly lines: number;
  /** Complexity of all methods added up. */
  readonly complexity: number;
}

const LOGICAL = new Set([ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken]);

const hasBody = (node: ts.Node): node is ts.FunctionLikeDeclaration & { body: ts.Node } =>
  ts.isFunctionLike(node) && !!(node as ts.FunctionLikeDeclaration).body;

const isBranch = (node: ts.Node) =>
  ts.isIterationStatement(node, false) || ts.isSwitchStatement(node) || ts.isCatchClause(node) || ts.isConditionalExpression(node);

/** A new run of `&&`, `||` or `??`; the same operator again costs nothing more. */
function startsLogic(node: ts.Node): boolean {
  if (!ts.isBinaryExpression(node) || !LOGICAL.has(node.operatorToken.kind)) return false;
  return !ts.isBinaryExpression(node.parent) || node.parent.operatorToken.kind !== node.operatorToken.kind;
}

/** Points and deepest level of one body; functions inside are counted for themselves. */
export function complexityOf(body: ts.Node): { points: number; depth: number } {
  let points = 0;
  let deepest = 0;
  const enter = (depth: number) => {
    points += 1 + depth;
    deepest = Math.max(deepest, depth + 1);
  };
  const visitIf = (node: ts.IfStatement, depth: number, isElseIf: boolean): void => {
    if (isElseIf) points += 1;
    else enter(depth);
    visit(node.expression, depth);
    visit(node.thenStatement, depth + 1);
    const rest = node.elseStatement;
    if (!rest) return;
    if (ts.isIfStatement(rest)) return visitIf(rest, depth, true);
    points += 1;
    visit(rest, depth + 1);
  };
  const visit = (node: ts.Node, depth: number): void => {
    if (hasBody(node)) return;
    if (ts.isIfStatement(node)) return visitIf(node, depth, false);
    if (startsLogic(node)) points += 1;
    if (isBranch(node)) enter(depth);
    ts.forEachChild(node, (child) => visit(child, isBranch(node) ? depth + 1 : depth));
  };
  visit(body, 0);
  return { points, depth: deepest };
}

/** Lines with code between the start and the end of a node, without the functions inside. */
function ownLines(node: ts.Node, tree: ts.SourceFile): number {
  const first = lineOf(node, tree);
  const text = tree.text.slice(node.getStart(tree), node.end).split("\n");
  const isCode = text.map((line) => !/^\s*($|\/\/|\/?\*)/.test(line));
  const leaveOut = (child: ts.Node): void => {
    if (!hasBody(child)) return void ts.forEachChild(child, leaveOut);
    const start = lineOf(child, tree) - first;
    const end = tree.getLineAndCharacterOfPosition(child.end).line + 1 - first;
    isCode.fill(false, start + 1, end + 1);
  };
  ts.forEachChild(node, leaveOut);
  return isCode.filter(Boolean).length;
}

/** Names of the `let` variables of this body that a function inside reads or writes. */
function sharedVariables(body: ts.Node): number {
  const names = new Set<string>();
  const collect = (node: ts.Node): void => {
    if (hasBody(node)) return;
    if (ts.isVariableDeclarationList(node) && node.flags & ts.NodeFlags.Let) {
      for (const { name } of node.declarations) if (ts.isIdentifier(name)) names.add(name.text);
    }
    ts.forEachChild(node, collect);
  };
  collect(body);
  const used = new Set<string>();
  const look = (node: ts.Node, isInside: boolean): void => {
    if (isInside && ts.isIdentifier(node) && names.has(node.text)) used.add(node.text);
    ts.forEachChild(node, (child) => look(child, isInside || hasBody(node)));
  };
  ts.forEachChild(body, (child) => look(child, false));
  return used.size;
}

/** `attach › move`: the functions and classes around a function, the nearest two. */
function fullName(node: ts.Node, tree: ts.SourceFile): string {
  const names = [nameOf(node, tree)];
  for (let at = node.parent; at && names.length < 2; at = at.parent) {
    if (hasBody(at) || ts.isClassLike(at)) names.unshift(nameOf(at, tree));
  }
  return names.join(" › ");
}

/** Measures every function of a file, the ones inside others too. */
export function functionLoads({ path, tree }: Source): FunctionLoad[] {
  const loads: FunctionLoad[] = [];
  const visit = (node: ts.Node): void => {
    if (hasBody(node)) {
      const { points, depth } = complexityOf(node.body);
      const place = { path, line: lineOf(node, tree), name: fullName(node, tree) };
      const parameters = node.parameters.length;
      loads.push({ ...place, complexity: points, depth, lines: ownLines(node, tree), parameters, shared: sharedVariables(node.body) });
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return loads;
}

/** Measures every class of a file. */
export function classLoads({ path, tree }: Source): ClassLoad[] {
  const loads: ClassLoad[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isClassLike(node)) {
      const bodies = node.members.filter((member) => hasBody(member));
      const complexity = bodies.reduce((sum, member) => sum + complexityOf(member.body).points, 0);
      const lines = tree.getLineAndCharacterOfPosition(node.end).line + 2 - lineOf(node, tree);
      const fields = node.members.filter(ts.isPropertyDeclaration).length;
      loads.push({ path, line: lineOf(node, tree), name: nameOf(node, tree), methods: bodies.length, fields, lines, complexity });
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return loads;
}
