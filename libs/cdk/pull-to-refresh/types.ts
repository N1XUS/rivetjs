import type { Gesture } from "../gestures/index.tsx";

/** What a host can set for the list. Read when it is needed, so getters keep it live. */
export interface PullToRefreshOptions {
  /** Loads the list again. The indicator stays until the promise settles. */
  onRefresh?: () => unknown;
  /** When the app keeps the state itself: after `onRefresh` the indicator stays as long as this is true. */
  isRefreshing?: boolean;
  /** Keeps the list from following a finger, and from loading. */
  isDisabled?: boolean;
  /** Turns off the ticks a phone gives in the hand. */
  isSilent?: boolean;
  /** A mouse selects text instead of pulling. Fingers and the wheel still pull. */
  isSelectable?: boolean;
  /** Called when loading begins and when it is over. */
  onRefreshingChange?: (isRefreshing: boolean) => void;
  /** Pulled so far that letting go loads, or not any more. After a pull that loads it is `false` once loading has begun. */
  onArmedChange?: (isArmed: boolean) => void;
  /** How far the list is pulled: `0` at rest, `1` where letting go loads, more beyond. Also `--pull-progress` on the indicator. */
  onProgress?: (progress: number) => void;
}

/** What a host calls to load, to show that something loads, and to pass a press on. */
export interface PullToRefreshController extends Gesture {
  /** Whether the list waits for new content now. */
  readonly isRefreshing: boolean;
  /** The same as a pull, for a button or a key. */
  refresh(): void;
  /** Shows or hides the indicator without calling `onRefresh`. */
  setRefreshing(isRefreshing: boolean): void;
}
