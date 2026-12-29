import type { Gesture } from "../gestures/index.tsx";
import type { DialRange } from "./scale.ts";

/** What an app passes to `attachRadialDial` to set the scale and hear about changes. */
export interface RadialDialOptions extends DialRange {
  /** Keeps fingers from turning the dial. `show` still works. */
  isDisabled?: boolean;
  /** Turns off the ticks in the hand with every step. */
  isSilent?: boolean;
  /** Writes the number in the middle, and what a screen reader hears unless `valueText` is given. */
  formatValue: (value: number) => string;
  /** Says the value to a screen reader, when it needs other words than the number. */
  valueText?: (value: number) => string;
  /** Called with every step the pointer passes. */
  onChange?: (value: number) => void;
  /** Called when the dial has stopped on a step. */
  onChangeEnd?: (value: number) => void;
  /** Called when a finger took the dial, or let it go. */
  onHold?: (isHeld: boolean) => void;
}

/** Turns an attached dial from code, and lets go of it. */
export interface RadialDialController extends Gesture {
  /** The value of the step the dial is on right now. */
  readonly value: number;
  /** Someone else changed the value: the dial turns there. Ignored while a finger or a flick turns it. */
  show(value: number): void;
  /** Takes the `input` event of the range input: a key, or a screen reader. */
  input(event: Event): void;
  /** Reads everything again after `min`, `max`, `step`, the marks or a format changed. */
  refresh(): void;
  /** Sends one wave around the marks: time is up, it is done. */
  wave(): void;
}
