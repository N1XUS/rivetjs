import ts from "typescript";
import { isLeftOut, labelOf } from "./alike.ts";
import { lineOf, nameOf, type Source } from "./sources.ts";

/** One place where a repeated piece of code stands. */
export interface Place {
  /** File and line, `path:line`. */
  readonly at: string;
  readonly path: string;
  readonly name: string;
  readonly lines: number;
  /** Functions and members it calls or reads, to tell a copy from a chance likeness. */
  readonly words: ReadonlySet<string>;
}

/** The same piece of code in several files. */
export interface Repeat {
  readonly places: readonly Place[];
  readonly files: number;
  /** Lines that go when one place keeps the code and the others call it with one line. */
  readonly saved: number;
  /** How many of the words the places have in common, from 0 to 1. */
  readonly sameWords: number;
}

/** What counts as a repeat worth a look. */
export interface RepeatLimits {
  /** Nodes of the tree after lists of like parts became one part. */
  readonly smallest: number;
  /** Files in which it has to stand. */
  readonly fewestFiles: number;
}

interface Shape {
  readonly text: string;
  readonly size: number;
}

/**
 * Shape of a node without names. Like parts in a row count once, so a function of three options is the same as
 * its copy with four.
 */
function shapeOf(node: ts.Node, known: Map<ts.Node, Shape>): Shape {
  const parts: Shape[] = [];
  ts.forEachChild(node, (child) => {
    if (isLeftOut(child)) return;
    const part = shapeOf(child, known);
    if (parts.at(-1)?.text !== part.text) parts.push(part);
  });
  const inner = parts.map(({ text }) => text).join(",");
  const shape = { text: ids.of(`${labelOf(node)}(${inner})`), size: parts.reduce((sum, { size }) => sum + size, 1) };
  known.set(node, shape);
  return shape;
}

/** Short names for long texts, so that a shape does not hold the whole tree below it. */
const ids = {
  known: new Map<string, string>(),
  of(text: string): string {
    const id = this.known.get(text) ?? this.known.size.toString(36);
    this.known.set(text, id);
    return id;
  },
};

/** Code that could move into a function of its own: a function, a class, a statement, an element. */
const isMovable = (node: ts.Node) =>
  ts.isFunctionLike(node) || ts.isClassLike(node) || ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node) || (ts.isStatement(node) && !ts.isBlock(node));

function wordsOf(nodes: readonly ts.Node[], tree: ts.SourceFile): Set<string> {
  const words = new Set<string>();
  const visit = (node: ts.Node): void => {
    if (isLeftOut(node)) return;
    if (ts.isPropertyAccessExpression(node)) words.add(`.${node.name.text}`);
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) words.add(`${node.expression.text}()`);
    if (ts.isJsxOpeningLikeElement(node)) words.add(`<${node.tagName.getText(tree)}`);
    ts.forEachChild(node, visit);
  };
  nodes.forEach(visit);
  return words;
}

/** A piece of one file: one node, or statements that follow each other. */
interface Found {
  readonly source: Source;
  readonly nodes: readonly ts.Node[];
  readonly start: number;
  readonly end: number;
}

const LONGEST_RUN = 6;

/** Statements that follow each other: a copied beginning of a function is no node of its own. */
function runsOf(node: ts.Node): ts.Node[][] {
  if (!ts.isBlock(node) && !ts.isSourceFile(node)) return [];
  const list = node.statements.filter((statement) => !isLeftOut(statement));
  const runs: ts.Node[][] = [];
  for (let from = 0; from < list.length; from++) for (let to = from + 2; to <= Math.min(list.length, from + LONGEST_RUN); to++) runs.push(list.slice(from, to));
  return runs;
}

function collect(sources: readonly Source[], smallest: number): Map<string, Found[]> {
  const groups = new Map<string, Found[]>();
  for (const source of sources) {
    const known = new Map<ts.Node, Shape>();
    shapeOf(source.tree, known);
    const add = (nodes: readonly ts.Node[]): void => {
      const shapes = nodes.map((node) => known.get(node)!);
      if (shapes.reduce((sum, { size }) => sum + size, 0) < smallest) return;
      const key = shapes.map(({ text }) => text).join(" ");
      const group = groups.get(key) ?? [];
      group.push({ source, nodes, start: nodes[0]!.getStart(source.tree), end: nodes.at(-1)!.end });
      groups.set(key, group);
    };
    const visit = (node: ts.Node): void => {
      if (isLeftOut(node)) return;
      if (isMovable(node)) add([node]);
      runsOf(node).forEach(add);
      ts.forEachChild(node, visit);
    };
    visit(source.tree);
  }
  return groups;
}

/** Lines of a node, without the comment above it. */
const linesOf = (node: ts.Node, tree: ts.SourceFile) =>
  tree.getLineAndCharacterOfPosition(node.end).line - tree.getLineAndCharacterOfPosition(node.getStart(tree)).line + 1;

function placeOf({ source, nodes }: Found): Place {
  const { path, tree } = source;
  const line = lineOf(nodes[0]!, tree);
  // Types and comments may stand between two statements: they are not a part of the copy.
  const lines = nodes.reduce((sum, node) => sum + linesOf(node, tree), 0);
  const first = nodes[0]!;
  const named = ts.isVariableStatement(first) ? first.declarationList.declarations[0]! : first;
  return { at: `${path}:${line}`, path, name: nameOf(named, tree), lines, words: wordsOf(nodes, tree) };
}

/** Share of the words of a place that most of the others have too, on average. */
function agreement(places: readonly Place[]): number {
  const count = new Map<string, number>();
  for (const { words } of places) for (const word of words) count.set(word, (count.get(word) ?? 0) + 1);
  const common = [...count.values()].filter((times) => times * 2 > places.length).length;
  const shares = places.map(({ words }) =>
    words.size ? [...words].filter((word) => count.get(word)! * 2 > places.length).length / Math.max(words.size, common) : 0,
  );
  return shares.reduce((sum, share) => sum + share, 0) / places.length;
}

function toRepeat(group: readonly Found[]): Repeat {
  const places = group.map(placeOf);
  const lines = places.map((place) => place.lines);
  const saved = lines.reduce((sum, count) => sum + count, 0) - Math.max(...lines) - (places.length - 1);
  return { places, files: new Set(places.map(({ path }) => path)).size, saved, sameWords: agreement(places) };
}

/** Which parts of the files already belong to a repeat, so that no line counts twice. */
class Taken {
  readonly #spans = new Map<Source, [start: number, end: number][]>();

  /** The pieces that are still free. They are not taken until `take`, but two of them never overlap. */
  freeOf(group: readonly Found[]): Found[] {
    const free: Found[] = [];
    for (const found of group) {
      const { source, start, end } = found;
      const overlaps = ([from, to]: readonly [number, number]) => start < to && end > from;
      const isTaken = this.#spans.get(source)?.some(overlaps) || free.some((other) => other.source === source && overlaps([other.start, other.end]));
      if (!isTaken) free.push(found);
    }
    return free;
  }

  take(group: readonly Found[]): void {
    for (const { source, start, end } of group) this.#spans.set(source, [...(this.#spans.get(source) ?? []), [start, end]]);
  }
}

const filesOf = (group: readonly Found[]) => new Set(group.map(({ source }) => source)).size;

/** Finds code that stands in several files, whatever its names and the number of its options, the most lines first. */
export function repeatsOf(sources: readonly Source[], { smallest, fewestFiles }: RepeatLimits): Repeat[] {
  const taken = new Taken();
  const repeats: Repeat[] = [];
  const worthOf = (group: Found[]) => {
    const { saved, sameWords } = toRepeat(group);
    return { group, worth: saved * sameWords };
  };
  const bestFirst = [...collect(sources, smallest).values()]
    .filter((group) => filesOf(group) >= fewestFiles)
    .map(worthOf)
    .sort((one, two) => two.worth - one.worth);
  for (const { group } of bestFirst) {
    const free = taken.freeOf(group);
    if (filesOf(free) < fewestFiles) continue;
    taken.take(free);
    repeats.push(toRepeat(free));
  }
  return repeats.filter(({ saved }) => saved > 0).sort((one, two) => two.saved - one.saved);
}

/** Lines of code in these files, without imports, types and comments between the statements. */
function codeLines(sources: readonly Source[]): number {
  return sources.reduce((sum, { tree }) => tree.statements.reduce((all, node) => (isLeftOut(node) ? all : all + linesOf(node, tree)), sum), 0);
}

/** Which share of the smaller of two components stands in the other one too: what sharing the code would take out of it. */
export function sharedShare(one: readonly Source[], two: readonly Source[]): number {
  const [small, big] = codeLines(one) < codeLines(two) ? [one, two] : [two, one];
  const paths = new Set(small.map(({ path }) => path));
  let lines = 0;
  for (const { places, sameWords } of repeatsOf([...small, ...big], { smallest: 8, fewestFiles: 2 })) {
    const inside = places.filter(({ path }) => paths.has(path));
    if (sameWords < 0.6 || inside.length === places.length) continue;
    lines += inside.reduce((sum, place) => sum + place.lines, 0);
  }
  return lines / codeLines(small);
}
