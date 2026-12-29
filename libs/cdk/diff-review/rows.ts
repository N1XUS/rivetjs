import type { DiffChange, DiffDecisions, DiffPart, DiffSame } from "./types.ts";

/** One line of either text. */
export interface DiffLineRow {
  /** Tells a line from the two buttons and a fold. */
  readonly type: "line";
  /** Names the row. It stays the same when the change gets its answer. */
  readonly key: string;
  /** What it looks like now: a line of a change that has its answer is an ordinary one. */
  readonly kind: "same" | "added" | "removed";
  /** The words of the line, without its line end. */
  readonly text: string;
  /** Number of the line in the old text, if it stands there. */
  readonly before?: number;
  /** Number of the line in the new text, if it stands there. */
  readonly after?: number;
}

/** The two buttons of a change that waits. */
export interface DiffActionsRow {
  /** Tells the buttons from a line and a fold. */
  readonly type: "actions";
  /** Names the row, which goes when the answer comes. */
  readonly key: string;
  /** The change that the buttons answer. */
  readonly change: DiffChange;
}

/** Unchanged lines that are folded into one row. */
export interface DiffFoldRow {
  /** Tells a fold from a line and the two buttons. */
  readonly type: "fold";
  /** Names the row, which goes when the lines are opened. */
  readonly key: string;
  /** The part they are in: put it into `opened` to show them. */
  readonly id: string;
  /** How many lines are not shown. */
  readonly count: number;
  /** A patch did not say them: nothing to open. */
  readonly isUnknown: boolean;
}

/** One row of a review, from top to bottom. */
export type DiffRow = DiffLineRow | DiffActionsRow | DiffFoldRow;

/** What decides which unchanged lines are folded. */
export interface DiffRowsOptions {
  /** Unchanged lines shown before and after a change. @default 3 */
  context?: number;
  /** The `id` of each unchanged part that is shown whole. */
  opened?: readonly string[];
}

/** Makes the rows of a review. The same line keeps its key before and after an answer, so that it can move. */
export function diffRows(
  parts: readonly DiffPart[],
  decisions: DiffDecisions,
  { context = 3, opened = [] }: DiffRowsOptions = {},
): DiffRow[] {
  return parts.flatMap((part, index): DiffRow[] => {
    if (part.kind === "gap")
      return [{ type: "fold", key: part.id, id: part.id, count: part.count, isUnknown: true }];
    if (part.kind === "change") return rowsOfChange(part, decisions[part.id]);
    if (opened.includes(part.id)) return sameRows(part);
    // Nothing changes above the first part and below the last one, so there is no context to show.
    return foldedRows(part, index === 0 ? 0 : context, index === parts.length - 1 ? 0 : context);
  });
}

/** Makes rows of the old and the new lines, and of the two buttons while there is no answer. */
function rowsOfChange(change: DiffChange, decision: DiffDecisions[string] | undefined): DiffRow[] {
  const { id, removed, added, before, after } = change;
  const rows: DiffRow[] = [];
  if (decision !== "kept") {
    const kind = decision ? "same" : "removed";
    removed.forEach((text, i) => {
      const row = { type: "line", key: `${id}-old-${i}`, kind, text, before: before + i } as const;
      rows.push(decision ? { ...row, after: after + i } : row);
    });
  }
  if (decision !== "undone") {
    const kind = decision ? "same" : "added";
    added.forEach((text, i) =>
      rows.push({ type: "line", key: `${id}-new-${i}`, kind, text, after: after + i }),
    );
  }
  if (!decision) rows.push({ type: "actions", key: `${id}-actions`, change });
  return rows;
}

/** Makes rows of unchanged lines from `from` up to `to`. */
const sameRows = ({ id, lines, before, after }: DiffSame, from = 0, to = lines.length): DiffRow[] =>
  lines.slice(from, to).map((text, i) => ({
    type: "line",
    key: `${id}-${from + i}`,
    kind: "same",
    text,
    before: before + from + i,
    after: after + from + i,
  }));

/** Shows only the lines next to a change and folds the ones between them. */
function foldedRows(part: DiffSame, top: number, bottom: number): DiffRow[] {
  const { id, lines } = part;
  const count = lines.length - top - bottom;
  // A button in place of one line would take as much room as the line.
  if (count <= 1) return sameRows(part);
  return [
    ...sameRows(part, 0, top),
    { type: "fold", key: `${id}-fold`, id, count, isUnknown: false },
    ...sameRows(part, lines.length - bottom),
  ];
}
