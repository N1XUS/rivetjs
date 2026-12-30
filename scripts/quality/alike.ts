import ts from "typescript";
import { lineOf, nameOf, type Source } from "./sources.ts";

/** A piece of code and the shapes its syntax tree is made of. */
export interface Piece {
  /** Where it is, `path:line` or a folder. */
  readonly at: string;
  readonly name: string;
  /** Nodes of the tree: its size, whatever the formatting. */
  readonly size: number;
  /** How often every small shape occurs in it. */
  readonly shapes: ReadonlyMap<string, number>;
}

/** Two pieces and how much of their shape is the same, from 0 to 1. */
export interface Pair {
  readonly a: Piece;
  readonly b: Piece;
  /** Same shapes out of all shapes of both. */
  readonly same: number;
}

/** Types, imports and exports are not code that runs. */
export const isLeftOut = (node: ts.Node) =>
  ts.isImportDeclaration(node) || ts.isExportDeclaration(node) || ts.isInterfaceDeclaration(node) || ts.isTypeNode(node) || ts.isTypeAliasDeclaration(node);

/** The kind of a node, with the operator where one kind covers many. Never a name or a word. */
export function labelOf(node: ts.Node): string {
  if (ts.isBinaryExpression(node)) return `b${node.operatorToken.kind}`;
  if (ts.isPrefixUnaryExpression(node)) return `u${node.operator}`;
  return String(node.kind);
}

function childrenOf(node: ts.Node): ts.Node[] {
  const children: ts.Node[] = [];
  ts.forEachChild(node, (child) => void (isLeftOut(child) || children.push(child)));
  return children;
}

/**
 * Adds the shapes under a node: a parent, the node and three children in a row (pq-grams).
 * A copy with other names has the same shapes, a copy with a few changed lines most of them.
 */
export function addShapes(node: ts.Node, shapes: Map<string, number>, above = "^"): number {
  const label = labelOf(node);
  const children = childrenOf(node);
  const row = ["*", ...children.map(labelOf), "*"];
  for (let at = 0; children.length && at + 2 < row.length; at++) {
    const shape = `${above}/${label}:${row[at]},${row[at + 1]},${row[at + 2]}`;
    shapes.set(shape, (shapes.get(shape) ?? 0) + 1);
  }
  return children.reduce((size, child) => size + addShapes(child, shapes, label), 1);
}

const isPiece = (node: ts.Node) => ts.isClassLike(node) || (ts.isFunctionLike(node) && !!(node as ts.FunctionLikeDeclaration).body);

/** Functions and classes of a file that are big enough to be worth sharing. */
export function piecesOf({ path, tree }: Source, smallest: number): Piece[] {
  const pieces: Piece[] = [];
  const visit = (node: ts.Node): void => {
    if (isPiece(node)) {
      const shapes = new Map<string, number>();
      const size = addShapes(node, shapes);
      if (size >= smallest) pieces.push({ at: `${path}:${lineOf(node, tree)}`, name: nameOf(node, tree), size, shapes });
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return pieces;
}

/** Folders of components, each as one piece. */
export function componentPieces(sources: readonly Source[]): Piece[] {
  const folders = new Map<string, { size: number; shapes: Map<string, number> }>();
  for (const { path, tree } of sources) {
    const folder = /^libs\/(?:cdk|ui\/src\/components)\/[^/]+(?=\/)/.exec(path)?.[0];
    if (!folder) continue;
    const entry = folders.get(folder) ?? { size: 0, shapes: new Map() };
    entry.size += addShapes(tree, entry.shapes);
    folders.set(folder, entry);
  }
  return [...folders].map(([at, entry]) => ({ at, name: at.split("/").at(-1)!, ...entry }));
}

/** A piece with its shapes as numbers, the rarest first, and what they weigh. */
interface Weighed {
  readonly piece: Piece;
  readonly weight: number;
  /** Weight per shape: how often it occurs here times how rare it is. */
  readonly worths: ReadonlyMap<number, number>;
}

/** Rare shapes weigh more than common ones: an `if` says nothing, an odd loop a lot. */
function weigh(pieces: readonly Piece[]): Weighed[] {
  const seenIn = new Map<string, number>();
  for (const { shapes } of pieces) for (const shape of shapes.keys()) seenIn.set(shape, (seenIn.get(shape) ?? 0) + 1);
  const rarestFirst = [...seenIn].sort((x, y) => x[1] - y[1]);
  const idOf = new Map(rarestFirst.map(([shape], id) => [shape, id]));
  return pieces.map((piece) => {
    const entries = [...piece.shapes].map(([shape, count]) => [idOf.get(shape)!, count * Math.log((pieces.length + 1) / seenIn.get(shape)!)] as const);
    const worths = new Map(entries.sort((x, y) => x[0] - y[0]));
    return { piece, worths, weight: entries.reduce((sum, [, worth]) => sum + worth, 0) };
  });
}

/** The rarest shapes of a piece. A piece that is alike enough has at least one of them. */
function tellingShapes({ worths, weight }: Weighed, least: number): number[] {
  const telling: number[] = [];
  let rest = weight;
  for (const [shape, worth] of worths) {
    if (rest < least * weight) break;
    telling.push(shape);
    rest -= worth;
  }
  return telling;
}

function sameShare(one: Weighed, two: Weighed): number {
  const [small, big] = one.worths.size < two.worths.size ? [one, two] : [two, one];
  let common = 0;
  for (const [shape, worth] of small.worths) common += Math.min(worth, big.worths.get(shape) ?? 0);
  return common / (one.weight + two.weight - common);
}

/** Finds the pairs that share at least `least` of their shape, the most code first. */
export function pairsOf(pieces: readonly Piece[], least: number, mayPair: (a: Piece, b: Piece) => boolean): Pair[] {
  const holders = new Map<number, Weighed[]>();
  const pairs: Pair[] = [];
  for (const one of weigh(pieces)) {
    const candidates = new Set<Weighed>();
    for (const shape of tellingShapes(one, least)) {
      const others = holders.get(shape) ?? [];
      for (const other of others) candidates.add(other);
      holders.set(shape, others);
      others.push(one);
    }
    for (const other of candidates) {
      if (!mayPair(other.piece, one.piece)) continue;
      const same = sameShare(other, one);
      if (same >= least) pairs.push({ a: other.piece, b: one.piece, same });
    }
  }
  const amount = ({ a, b, same }: Pair) => same * Math.min(a.size, b.size);
  return pairs.sort((x, y) => amount(y) - amount(x));
}

/** Joins pairs into groups, so that five copies are one finding and not ten. */
export function groupsOf(pairs: readonly Pair[]): Piece[][] {
  const groupOf = new Map<Piece, Set<Piece>>();
  for (const { a, b } of pairs) {
    const [one, two] = [groupOf.get(a) ?? new Set([a]), groupOf.get(b) ?? new Set([b])];
    if (one === two) continue;
    for (const piece of two) one.add(piece);
    for (const piece of one) groupOf.set(piece, one);
  }
  const extra = (group: Piece[]) => group.reduce((sum, { size }) => sum + size, 0) - Math.max(...group.map(({ size }) => size));
  return [...new Set(groupOf.values())].map((group) => [...group]).sort((x, y) => extra(y) - extra(x));
}
