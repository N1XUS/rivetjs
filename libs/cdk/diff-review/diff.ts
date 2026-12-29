import { gather, keep, stepsBetween } from "./steps.ts";
import type { DiffChange, DiffDecision, DiffDecisions, DiffPart } from "./types.ts";

/** Compares two texts line by line and gives what is equal and what has changed. */
export function diffLines(before: string, after: string): DiffPart[] {
  const a = linesOf(before);
  if (before === after) return gather(a.map(keep));
  const b = linesOf(after);
  // What is equal at both ends needs no search.
  const shorter = Math.min(a.length, b.length);
  let start = 0;
  while (start < shorter && a[start] === b[start]) start++;
  let end = 0;
  while (end < shorter - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
  return gather([
    ...a.slice(0, start).map(keep),
    ...stepsBetween(a.slice(start, a.length - end), b.slice(start, b.length - end)),
    ...a.slice(a.length - end).map(keep),
  ]);
}

/** Cuts a text into lines. An empty text has none, not one empty line. */
const linesOf = (text: string): string[] => (text ? text.split("\n") : []);

/** Picks the changes out of the parts, for a count or a list of your own. */
export const changesOf = (parts: readonly DiffPart[]): DiffChange[] =>
  parts.filter((part): part is DiffChange => part.kind === "change");

/** Gives the same answer to every change, for a button "Keep all". */
export const decideAll = (parts: readonly DiffPart[], decision: DiffDecision): DiffDecisions =>
  Object.fromEntries(changesOf(parts).map(({ id }) => [id, decision]));

/**
 * Writes the text with the changes that were kept. A change without an answer counts as `open`: `"undone"` leaves the old lines,
 * `"kept"` takes the new ones. Throws on a `gap`, whose lines nobody knows.
 */
export function resolveDiff(
  parts: readonly DiffPart[],
  decisions: DiffDecisions,
  open: DiffDecision = "undone",
): string {
  return parts
    .flatMap((part) => {
      if (part.kind === "gap")
        throw new Error("resolveDiff: the patch leaves out lines. Give readPatch the old text of the file.");
      if (part.kind === "same") return part.lines;
      return (decisions[part.id] ?? open) === "kept" ? part.added : part.removed;
    })
    .join("\n");
}
