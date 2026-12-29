import type { Gesture } from "../gestures/index.tsx";

/** `rest`: the lower part shows. `full`: the card covers the layer. `back`: the layer is in front, the card is away. */
export type LayeredCardPosition = "rest" | "full" | "back";

/** Where the card is, as three shares that an app can draw with. */
export interface LayeredCardProgress {
  /** `0` at rest, `1` when the card is full. */
  progress: number;
  /** `0` at rest, `1` where letting go loads. */
  pull: number;
  /** `0` at rest, `1` when the layer is in front. */
  reveal: number;
}

/** What an app passes to `attachLayeredCard` to hear of the card and to decide what it may do. */
export interface LayeredCardOptions {
  /** A person is about to change the position. Return `false` to refuse. Scrolling cannot be refused, it is only reported. */
  onPositionChange?: (position: LayeredCardPosition) => unknown;
  /** Every change of the three numbers. Read once. */
  onProgress?: (progress: LayeredCardProgress) => void;
  /** Loads, after the card was pulled down. The ring stays until the promise settles. Without it a pull only springs back. */
  onRefresh?: () => unknown;
  /** When the app keeps the state itself: after `onRefresh` the ring stays as long as this is true. */
  isRefreshing?: boolean;
  /** Loading has started or ended, whoever has asked for it. */
  onRefreshingChange?: (isRefreshing: boolean) => void;
  /** The card comes to rest low or full, never between. The view needs CSS scroll snap for the browser's own scrolling. */
  isSettling?: boolean;
  /** Turns off the short vibration of a phone at the mark. */
  isSilent?: boolean;
  /** A mouse selects text instead of pulling. Fingers and the wheel still pull. */
  isSelectable?: boolean;
}

/** How `go` takes the card to its new position. */
interface LayeredCardGoOptions {
  /** Puts it there at once, without a motion. */
  isInstant?: boolean;
}

/** Moves an attached card from code, and lets go of it. */
export interface LayeredCardController extends Gesture {
  /** Where the card is, or is on its way to. */
  readonly position: LayeredCardPosition;
  /** Whether it is loading right now, with the ring in sight. */
  readonly isRefreshing: boolean;
  /** Moves there, or jumps. Does not ask `onPositionChange`. Nothing happens when that is the last position it had. */
  go(position: LayeredCardPosition, options?: LayeredCardGoOptions): void;
  /** What the title does: opens or closes, or brings the card back. */
  toggle(): void;
  /** Loads with `onRefresh`, as after a pull. */
  refresh(): void;
  /** Shows or hides the ring, for an app that keeps the state itself. */
  setRefreshing(isRefreshing: boolean): void;
}
