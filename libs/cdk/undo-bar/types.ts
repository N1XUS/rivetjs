/** Where the row stands. `"failed"` is `"idle"` again after `onCommit` was rejected. */
export type UndoBarState = "idle" | "pending" | "gone" | "failed";

/** What a host can set for the row. Read when it is needed, so getters keep it live. */
export interface UndoBarOptions {
  /** Milliseconds to change one's mind. `Infinity` waits for ever. @default 5000 */
  duration?: number;
  /**
   * The time is over: delete it for real. Called exactly once for each deletion that was not taken back, also when the page or the
   * row goes away first. When it returns a promise that is rejected, the row comes back.
   */
  onCommit?: () => unknown;
  /** Taken back with the button in the bar. */
  onUndo?: () => void;
  /** Called with every change. `error` comes with `"failed"`. */
  onStateChange?: (state: UndoBarState, error?: unknown) => void;
  /** What a screen reader hears when the row folds. */
  announcement?: string;
  /** Goes into the status, to be seen and heard, when `onCommit` failed. A function gets the reason. */
  errorMessage?: string | ((error: unknown) => string);
}

/** What a host calls to delete the row, and to take that back. */
export interface UndoBarController {
  /** Where the row stands now. */
  readonly state: UndoBarState;
  /** Folds the row and starts the clock. */
  remove(): void;
  /** Unfolds it, nothing is deleted. A row that is gone already is shown again; `onUndo` is not called for that. */
  undo(): void;
  /** Deletes it now, without waiting any longer. */
  commit(): void;
  /** Takes the message of a failed deletion away. */
  dismiss(): void;
  /** Ends the behaviour. A deletion that still waits is told to the app. */
  destroy(): void;
}
