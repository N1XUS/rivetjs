import type { Gesture } from "../gestures/index.tsx";
import type { Water } from "./water.ts";

/** One pot with its elements. */
export interface Pot {
  /** Names the pot in the options and on the page. */
  id: string;
  /** What it should hold, `undefined` without a goal. */
  goal: number | undefined;
  /** What the app said last. */
  given: number;
  /** What is in it now. */
  amount: number;
  /** Counts the moves the app has not answered yet. */
  waiting: number;
  /** The button of the pot. */
  element: HTMLElement;
  /** The glass, or the button itself when the pot has none. */
  tank: HTMLElement;
  /** The text that shows the amount. */
  text: HTMLElement | null;
  /** The water in the glass. */
  water: Water;
  /** What a finger can do with the button. */
  gestures: readonly Gesture[];
}

/** Where a glass is, in pixels from the corner of the root. */
export interface Box {
  /** From the left edge of the root to that of the glass. */
  left: number;
  /** From the top edge of the root to that of the glass. */
  top: number;
  /** How wide the glass is. */
  width: number;
  /** How high the glass is. */
  height: number;
}

/** A drop that has left a pot and is in no other yet. */
export interface Held {
  /** The pot it was taken from. */
  pot: Pot;
  /** How much it is, in the smallest unit. */
  amount: number;
  /** Where `move` wants it to land. */
  to?: Pot;
  /** Answers the promise of `move`. */
  done?: (isGood: boolean) => void;
}

/** A drop on its way into a pot. */
export interface Fall {
  /** Lets the drop land at once. */
  finish: () => void;
}

/** What goes on right now. All files of the pots share this one object. */
export interface Scene {
  /** The drop in the air, held or falling. */
  held: Held | undefined;
  /** The fall of that drop, once it was let go. */
  fall: Fall | undefined;
  /** The pots were let go of: nothing is told any more. */
  isGone: boolean;
}
