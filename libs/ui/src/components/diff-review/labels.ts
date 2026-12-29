/** The words of the review, to replace with those of your language. */
export interface DiffReviewLabels {
  /** Says how many changes wait. @default "2 to check" */
  left: (count: number) => string;
  /** Says how it went once all have an answer. @default "Both kept", "One kept", "None kept" */
  settled: (kept: number, total: number) => string;
  /** Said when the two texts are the same. @default "No changes" */
  empty: string;
  /** On the button that takes the new lines. @default "Keep" */
  keep: string;
  /** On the button that brings the old lines back. @default "Undo" */
  undo: string;
  /** On folded lines. `count` is formatted, `value` is the number. @default "24 unchanged lines" */
  unchanged: (count: string, value: number) => string;
  /** Said to screen readers before a line that is new. @default "Added" */
  added: string;
  /** Said to screen readers before a line that goes. @default "Removed" */
  removed: string;
  /** Names the two buttons of a change. @default "Change in line 12" */
  change: (line: number) => string;
}

/** Says how many of the changes were kept, in as few words as possible. */
function settled(kept: number, total: number): string {
  if (total === 1) return kept ? "Kept" : "Undone";
  if (!kept) return "None kept";
  if (kept === total) return total === 2 ? "Both kept" : "All kept";
  return kept === 1 ? "One kept" : `${kept} kept`;
}

export const DEFAULT_LABELS: DiffReviewLabels = {
  left: (count) => `${count} to check`,
  settled,
  empty: "No changes",
  keep: "Keep",
  undo: "Undo",
  unchanged: (count, value) => (value === 1 ? `${count} unchanged line` : `${count} unchanged lines`),
  added: "Added",
  removed: "Removed",
  change: (line) => `Change in line ${line}`,
};
