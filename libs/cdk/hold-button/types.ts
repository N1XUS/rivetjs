import type { Gesture } from "../gestures/index.tsx";

/** Where the button stands. `hint`: pressed too shortly, say what to do. */
export type HoldButtonState = "idle" | "holding" | "hint" | "busy" | "done";

/** What a host can set for the button. Read when it is needed, so getters keep it live. */
export interface HoldButtonOptions {
  /** How long to hold, in ms. @default 1100 */
  duration?: number;
  /** Keeps people from holding, by finger, mouse and key. */
  isDisabled?: boolean;
  /** Turns off the tick a phone gives in the hand at the end. */
  isSilent?: boolean;
  /** Held long enough. The button stays filled while the promise is open; a rejected one lets it go back. */
  onHold?: () => unknown;
  /** Called with every change. `error` comes with `idle` when `onHold` failed. */
  onStateChange?: (state: HoldButtonState, error?: unknown) => void;
  /** How long `done` stays, in ms. `Infinity`: until `reset()`. @default 1600 */
  resetAfter?: number;
}

/** What a host calls to pass events on and to end an answer. */
export interface HoldButtonController extends Gesture {
  /** Where the button stands now. */
  readonly state: HoldButtonState;
  /** Takes `keydown` and `keyup`: Space and Enter hold too. */
  key(event: KeyboardEvent): void;
  /** A click no finger made, such as one of a screen reader. */
  click(event: MouseEvent): void;
  /** Lets the button go back to how it was, from every state. */
  reset(): void;
}
