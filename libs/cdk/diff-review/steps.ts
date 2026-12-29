import type { DiffChange, DiffSame } from "./types.ts";

/** Two texts further apart than this are one big change: nobody reads such a diff line by line. */
const FURTHEST = 1500;

/** One line on the way from the old text to the new one: it stays, goes or comes. */
export type Step = readonly [kind: " " | "-" | "+", line: string];

/**
 * How far each diagonal of the edit grid has come. Diagonal `k` holds the places where `k` more lines of the old text than of the new one
 * are used up (Myers, "An O(ND) Difference Algorithm").
 */
interface Search {
  /** The lines of the old text. */
  readonly a: readonly string[];
  /** The lines of the new text. */
  readonly b: readonly string[];
  /** For each diagonal: how many old lines are used up. */
  readonly reach: Int32Array;
  /** The index of diagonal 0 in `reach`. */
  readonly middle: number;
}

/** A line that stands in both texts. */
export const keep = (line: string): Step => [" ", line];
/** A line that only the old text has. */
const remove = (line: string): Step => ["-", line];
/** A line that only the new text has. */
const add = (line: string): Step => ["+", line];

/** Finds the shortest way from the old lines to the new ones. */
export function stepsBetween(a: readonly string[], b: readonly string[]): Step[] {
  if (a.length && b.length) {
    const limit = Math.min(a.length + b.length, FURTHEST);
    const middle = limit + 1;
    const search: Search = { a, b, middle, reach: new Int32Array(2 * limit + 3) };
    const trace: Int32Array[] = [];
    for (let edits = 0; edits <= limit; edits++) {
      trace.push(search.reach.slice(middle - edits - 1, middle + edits + 2));
      if (goFurther(search, edits)) return walkBack(a, b, trace);
    }
  }
  return [...a.map(remove), ...b.map(add)];
}

/** Goes one edit further on every diagonal. `true` when one of them has come to the end of both texts. */
function goFurther({ a, b, reach, middle }: Search, edits: number): boolean {
  for (let k = -edits; k <= edits; k += 2) {
    const left = reach[middle + k - 1]!;
    const right = reach[middle + k + 1]!;
    let x = comesDown(k, edits, left, right) ? right : left + 1;
    while (x < a.length && x - k < b.length && a[x] === b[x - k]) x++;
    reach[middle + k] = x;
    if (x >= a.length && x - k >= b.length) return true;
  }
  return false;
}

/** Tells whether the best way to diagonal `k` adds a line. Otherwise it removes one. */
const comesDown = (k: number, edits: number, left: number, right: number): boolean =>
  k === -edits || (k !== edits && left < right);

/** Follows the trace from the end to the start and writes down each line on the way. */
function walkBack(a: readonly string[], b: readonly string[], trace: readonly Int32Array[]): Step[] {
  const steps: Step[] = [];
  let x = a.length;
  let y = b.length;
  for (let edits = trace.length - 1; edits > 0; edits--) {
    const reach = trace[edits]!;
    const k = x - y;
    const left = reach[k + edits]!;
    const right = reach[k + edits + 2]!;
    const isAdded = comesDown(k, edits, left, right);
    const fromX = isAdded ? right : left;
    const fromY = fromX - (isAdded ? k + 1 : k - 1);
    for (; x > fromX && y > fromY; y--) steps.push(keep(a[--x]!));
    steps.push(isAdded ? add(b[--y]!) : remove(a[--x]!));
  }
  while (x > 0) steps.push(keep(a[--x]!));
  return steps.reverse();
}

/** Puts steps that follow each other into parts. `before` and `after` are the numbers of the first line. */
export function gather(steps: Iterable<Step>, before = 1, after = 1): (DiffSame | DiffChange)[] {
  const parts: (DiffSame | DiffChange)[] = [];
  /** The lines of the last part, by the kind of their steps. */
  let lines: Record<Step[0], string[]>;
  let isInSame: boolean | undefined;
  for (const [kind, line] of steps) {
    const isSame = kind === " ";
    if (isSame !== isInSame) {
      isInSame = isSame;
      lines = { " ": [], "-": [], "+": [] };
      parts.push(
        isSame
          ? { kind: "same", id: `same-${before}`, lines: lines[" "], before, after }
          : { kind: "change", id: `change-${before}`, removed: lines["-"], added: lines["+"], before, after },
      );
    }
    lines![kind].push(line);
    if (kind !== "+") before++;
    if (kind !== "-") after++;
  }
  return parts;
}
