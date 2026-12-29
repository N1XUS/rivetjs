import type { Gesture } from "../gestures/index.tsx";
import type { RulerRange } from "./scale.ts";

/** What a host can set for the ruler. Read when it is needed, so getters keep it live. */
export interface RulerSliderOptions extends RulerRange {
  /** Every how many marks one is long and has a label. @default 5 */
  labelEvery?: number;
  /** Keeps a finger from moving the ruler. */
  isDisabled?: boolean;
  /** Turns off the ticks a phone gives in the hand. */
  isSilent?: boolean;
  /** The number, and what a screen reader hears unless `valueText` is given. */
  formatValue: (value: number) => string;
  /** The text beside the long marks. @default formatValue */
  formatLabel?: (value: number) => string;
  /** What a screen reader hears. @default formatValue */
  valueText?: (value: number) => string;
  /** Called with every mark that passes the needle. */
  onChange?: (value: number) => void;
  /** Called when the ruler has stopped. */
  onChangeEnd?: (value: number) => void;
}

/** What a host calls to pass events on, and to show another value. */
export interface RulerSliderController extends Gesture {
  /** The value under the needle now. */
  readonly value: number;
  /** Someone else changed the value: the ruler moves there. Ignored while a finger or a glide moves it. */
  show(value: number): void;
  /** Takes `input` of the range input: a key, or a screen reader. */
  input(event: Event): void;
  /** Draws again after `min`, `max`, `step` or a format changed. */
  refresh(): void;
}
