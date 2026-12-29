import type { TextAnimation, TextAnimationName } from "../text-transition/index.tsx";

/** What the button shows: itself, the work, a failure, the tick, or the card. */
export type MorphButtonStatus = "idle" | "pending" | "failed" | "done" | "card";

/** What an app passes to `attachMorphButton` to say where the shape grows and how texts change. */
export interface MorphButtonOptions {
  /** The edge of the button that stays where it is. The same as in your CSS. @default "center" */
  align?: "start" | "center" | "end";
  /** Where a taller shape goes: over the button, under it, or both. The same as in your CSS. @default "center" */
  side?: "top" | "center" | "bottom";
  /** Where the reason of a failure goes: under the button, or beside its end. Beside only while there is room. @default "bottom" */
  errorSide?: "bottom" | "end";
  /** How words change: a preset or a recipe of `@rivetjs/cdk/text-transition`. By default letters hand over to letters. */
  textAnimation?: TextAnimationName | TextAnimation;
  /** Writes the text for `0` to `100`, in `[data-morph-amount]`. @default "42%" */
  format?: (percent: number) => string;
  /** The card was pulled back into the button, or Escape was pressed. Call `go` with the status, or return `false`: it stays. */
  onStatusChange?: (status: "idle") => unknown;
}

/** Drives an attached button from code, and lets go of it. */
export interface MorphButtonController {
  /** What the button shows, or is on its way to. */
  readonly status: MorphButtonStatus;
  /** Whether a change is still under way. */
  readonly isMoving: boolean;
  /** Changes the status. Returns the milliseconds until the answer can be seen: the tick, or the line leaving its circle. */
  go(status: MorphButtonStatus): number;
  /** Shows how much is done, `0` to `100`. `undefined`: nobody knows. */
  progress(value: number | undefined): void;
  /** Takes a press that began before this was attached. A press it has seen is ignored. */
  press(event: PointerEvent): void;
  /** Takes a key of the page: Escape closes the card. */
  key(event: KeyboardEvent): void;
  /** Ends every motion and removes the listeners. */
  destroy(): void;
}
