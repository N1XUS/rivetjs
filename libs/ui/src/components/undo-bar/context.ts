import type { UndoBarState } from "@rivetjs/cdk/undo-bar";
import { createContext, useContext } from "@rivetjs/reactivity";

import type { UndoBarWord } from "./labels.ts";

/** What `useUndoBar()` returns, and what the `bar` function gets. */
export interface UndoBarControls {
  /** Where the row stands now. */
  state: () => UndoBarState;
  /** What `onCommit` was rejected with, while the state is `"failed"`. */
  error: () => unknown;
  /** Folds the row and starts the clock. */
  remove: () => void;
  /** Unfolds it, nothing is deleted. */
  undo: () => void;
  /** Deletes it now, without waiting for the clock. */
  commit: () => void;
}

/** What the root shares with its parts. */
export interface UndoBarContextValue {
  /** State and actions of the row. */
  controls: UndoBarControls;
  /** Takes the message of a failed deletion away. */
  dismiss: () => void;
  /** Looks up a word of the bar: the one of the app, or ours. */
  word: (name: UndoBarWord) => string;
  /** What a screen reader hears when the row folds. */
  announcement: () => string;
  /** The message of a failed deletion, empty when there is none. */
  failure: () => string;
}

export const UndoBarContext = createContext<UndoBarContextValue | undefined>(undefined);

/** The row a part belongs to. `part` names it in the error when there is none. */
export const useBar = (part: string): UndoBarContextValue => {
  const context = useContext(UndoBarContext);
  if (!context) throw new Error(`${part} outside UndoBar`);
  return context;
};

/** State and actions of the row, for your own parts inside an `UndoBar`. */
export const useUndoBar = (): UndoBarControls => useBar("useUndoBar()").controls;
