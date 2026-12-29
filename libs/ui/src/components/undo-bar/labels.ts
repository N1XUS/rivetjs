/** The words of the component. Each one that is missing stays English. */
export interface UndoBarLabels {
  /** Text of the bar, beside the ring. @default "Deleted" */
  deleted: string;
  /** Text of the button that takes it back. @default "Undo" */
  undo: string;
  /** Text of `UndoBar.Commit`, which deletes without waiting. @default "Delete now" */
  commit: string;
  /** Shown in the row and said when `onCommit` failed. A function gets the reason. @default "Could not delete it. Try again." */
  failed: string | ((error: unknown) => string);
}

/** The words that stand in the bar. */
export type UndoBarWord = "deleted" | "undo" | "commit";

export const DEFAULT_LABELS = {
  deleted: "Deleted",
  undo: "Undo",
  commit: "Delete now",
  failed: "Could not delete it. Try again.",
} satisfies UndoBarLabels;
