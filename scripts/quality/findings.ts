import { componentPieces, groupsOf, pairsOf, piecesOf, type Pair, type Piece } from "./alike.ts";
import { classLoads, functionLoads, type FunctionLoad } from "./load.ts";
import { repeatsOf, type Repeat } from "./repeats.ts";
import type { Source } from "./sources.ts";

/** One thing that makes the code dearer to read or to change. */
export interface Finding {
  /** What stays the same when lines move: the key of the baseline. */
  readonly key: string;
  /** How bad it is; only a bigger number than in the baseline is a new problem. */
  readonly value: number;
  /** One line for a person, with the place to open. */
  readonly text: string;
}

/** Limits of the skill `rivet-component-architecture`, "Files and comments". */
export const LIMITS = { complexity: 15, lines: 60, componentLines: 90, parameters: 4, shared: 6, methods: 25 };

/** From this share of the same shape two pieces count as copies. */
const COPY = 0.75;
/** Smaller copies are cheaper to keep than to share. */
const SMALLEST_COPY = 150;
/** From this share on two components are worth a look, see the plan of merging. */
const ALIKE_COMPONENTS = 0.7;
const SMALLEST_COMPONENT = 120;

/** A small piece is worth a helper when it stands in this many files, and the helper takes out this many lines. */
const REPEAT = { smallest: 20, fewestFiles: 3, saved: 20 };
/** Below this share of common words the pieces only look alike. */
const SAME_WORDS = 0.6;
/** Lists of class names are data: they look the same in every component and say something else. */
const isData = ({ path }: Source) => path.endsWith(".styles.ts");

const isComponent = ({ name, path }: FunctionLoad) => path.endsWith("x") && /^[A-Z]/.test(name.split(" › ").at(-1)!);

/** What is over the limit in one function. */
function loadFindings(load: FunctionLoad): Finding[] {
  const place = `${load.path}:${load.line}`;
  const over: [kind: string, value: number, limit: number, what: string][] = [
    ["complex", load.complexity, LIMITS.complexity, "cognitive complexity"],
    ["long", load.lines, isComponent(load) ? LIMITS.componentLines : LIMITS.lines, "lines"],
    ["arguments", load.parameters, LIMITS.parameters, "arguments"],
    ["shared", load.shared, LIMITS.shared, "variables shared with functions inside"],
  ];
  return over
    .filter(([, value, limit]) => value > limit)
    .map(([kind, value, limit, what]) => ({
      key: `${kind} ${load.path} ${load.name}`,
      value,
      text: `${place} ${load.name}: ${value} ${what}, limit ${limit}`,
    }));
}

const fileOf = ({ at }: Piece) => at.replace(/:\d+$/, "");
const percent = (share: number) => Math.round(share * 100);

function pairFinding(kind: string, { a, b, same }: Pair): Finding {
  const [one, two] = [a, b].map((piece) => `${fileOf(piece)} ${piece.name}`).sort();
  return { key: `${kind} ${one} = ${two}`, value: percent(same), text: `${a.at} ${a.name} is ${percent(same)} % the same as ${b.at} ${b.name}` };
}

/** Small pieces that stand in many files, the most lines first. */
export function repeatsIn(sources: readonly Source[]): Repeat[] {
  const code = sources.filter((source) => !isData(source));
  return repeatsOf(code, REPEAT).filter(({ saved, sameWords }) => saved >= REPEAT.saved && sameWords >= SAME_WORDS);
}

/** One finding per place, so that a new copy is new and a removed one takes nothing else with it. */
function repeatFindings({ places, files }: Repeat): Finding[] {
  return places.map(({ at, path, name, lines }) => ({
    key: `repeat ${path} ${name}`,
    value: 1,
    text: `${at} ${name}: ${lines} lines that stand in ${files} files, the first is ${places[0]!.at}`,
  }));
}

const libraryOf = ({ at }: Piece) => at.split("/")[1];

/** Everything that is over a limit in these sources, functions first, repeats last. */
export function findingsOf(sources: readonly Source[]): Finding[] {
  const pieces = sources.flatMap((source) => piecesOf(source, SMALLEST_COPY));
  const copies = pairsOf(pieces, COPY, (a, b) => fileOf(a) !== fileOf(b));
  const components = componentPieces(sources).filter(({ size }) => size >= SMALLEST_COMPONENT);
  const alike = pairsOf(components, ALIKE_COMPONENTS, (a, b) => libraryOf(a) === libraryOf(b));
  const classes = sources.flatMap(classLoads).filter(({ methods }) => methods > LIMITS.methods);
  return [
    ...sources.flatMap(functionLoads).flatMap(loadFindings),
    ...classes.map(({ path, line, name, methods }) => ({
      key: `class ${path} ${name}`,
      value: methods,
      text: `${path}:${line} ${name}: ${methods} methods, limit ${LIMITS.methods}`,
    })),
    ...alike.map((pair) => pairFinding("component", pair)),
    ...copies.map((pair) => pairFinding("copy", pair)),
    ...repeatsIn(sources).flatMap(repeatFindings),
  ];
}

/** Values by key. Two findings with one key (two callbacks of one name) keep the bigger value. */
export function toBaseline(findings: readonly Finding[]): Record<string, number> {
  const values = new Map<string, number>();
  for (const { key, value } of findings) values.set(key, Math.max(value, values.get(key) ?? 0));
  return Object.fromEntries([...values].sort(([one], [two]) => (one < two ? -1 : 1)));
}

/** Findings that are not in the baseline, or are worse there now. */
export function newFindings(findings: readonly Finding[], baseline: Readonly<Record<string, number>>): Finding[] {
  return findings.filter(({ key, value }) => value > (baseline[key] ?? 0));
}

/** Copies as groups, for the report that people read. */
export function copyGroups(sources: readonly Source[]): Piece[][] {
  const pieces = sources.flatMap((source) => piecesOf(source, SMALLEST_COPY));
  return groupsOf(pairsOf(pieces, COPY, (a, b) => fileOf(a) !== fileOf(b)));
}
