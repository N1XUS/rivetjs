import type { Gesture } from "../gestures/index.tsx";

/** At rest, with the promise of the app open, or with the answer on it. */
export type SlideToConfirmState = "idle" | "waiting" | "done";

/** What the app asks for. All of it is read at the moment it is needed. */
export interface SlideToConfirmOptions {
  /** Stops the thumb and the keys. */
  isDisabled?: boolean;
  /** No tick in the hand, at the end of the way and with the answer. */
  isSilent?: boolean;
  /** Runs at the end of the way. The bar waits for the promise; a rejected one lets the thumb spring back. */
  onConfirm?: () => unknown;
  /** Called with every new state. `error` comes with `idle` after a rejected promise. */
  onStateChange?: (state: SlideToConfirmState, error?: unknown) => void;
  /** Ready for the next time this many ms after `done`. Without it the bar stays done. */
  resetAfter?: number;
  /** Called with `0` to `1` for every movement of the thumb. Also written to `--slide-progress`. */
  onProgress?: (progress: number) => void;
  /** What a screen reader hears while the keys move the thumb. `isReady`: Enter confirms now. */
  valueText?: (percent: number, isReady: boolean) => string;
}

/** What `attachSlideToConfirm` returns: the state, and ways to move the bar. */
export interface SlideToConfirmController extends Gesture {
  /** Where the bar is now. */
  readonly state: SlideToConfirmState;
  /** Arrow keys move the thumb, Home and End go to the ends, Enter or Space confirms at the end. */
  key(event: KeyboardEvent): void;
  /** The focus left: an unfinished move goes back. */
  blur(): void;
  /** Confirms as if the thumb had reached the end. */
  confirm(): void;
  /**
   * Goes to a state without asking `onConfirm`, for an app that decides it elsewhere. `waiting` lasts until the next call.
   * `isInstant`: nothing moves, for a page that arrives in this state.
   */
  show(state: SlideToConfirmState, isInstant?: boolean): void;
  /** Goes back to the start, also while it waits. */
  reset(): void;
}
