import type { Gesture } from "../gestures/index.tsx";

/** Sides of the screen, the same in right to left pages. */
export type SwipeDirection = "left" | "right";

/** What the page is told, and what it allows. */
export interface CardDeckOptions {
  /** Cards stay where they are, for fingers and for `swipe`. */
  isDisabled?: boolean;
  /** Turns off the short vibration of a phone when a mark is reached. */
  isSilent?: boolean;
  /** The card is thrown. Put `data-gone` on it and `data-top` on the next one. */
  onSwipe: (key: string, direction: SwipeDirection) => void;
  /** The thrown card is out of sight: take it off the page. */
  onLeft: (key: string) => void;
  /**
   * How far a card is, on every frame: `-1` thrown to the left, `0` in its place, `1` thrown to the right. Also written to
   * `--card-deck-progress` on the card. Costs script while a card flies, so it runs only when it is given.
   */
  onProgress?: (progress: number, key: string) => void;
}

/** Throws cards from code, and lets go of the pile. */
export interface CardDeckController extends Gesture {
  /** Throws the top card, as a button does. */
  swipe(direction: SwipeDirection): void;
}
