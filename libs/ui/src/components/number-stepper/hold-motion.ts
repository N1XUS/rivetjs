import { holdNumber, nudgeNumber } from "@rivetjs/cdk/number-field";
import type { NumberFieldMotion } from "@rivetjs/cdk/number-field";

/**
 * Time until the next step of a held button, in milliseconds. Slower than a number field: small numbers, one
 * at a time.
 */
const restOf = (step: number): number => Math.max(90, 210 - step * 14);

/**
 * How the number moves while a button is held, with the number above the finger, and at an end of the range.
 * A held minus stops before the value of `stopBefore`.
 */
export const motionOf = (stopBefore: () => number | undefined): NumberFieldMotion => {
  const motion: NumberFieldMotion = {
    hold: (press, button, number) => {
      const root = button.closest("[data-slot=number-stepper]");
      return holdNumber(press, button, {
        ...number,
        class: "value-bubble value-bubble--lifted",
        turn: () => number.step(1, number.direction < 0 ? stopBefore() : undefined),
        rest: restOf,
        // Digits that change this fast are written, not rolled.
        onCount: (isCounting) => root?.toggleAttribute("data-counting", isCounting),
      });
    },
    refuse(input, direction) {
      const display = input.parentElement?.querySelector<HTMLElement>("[data-slot=number-stepper-display]");
      if (display) nudgeNumber(display, direction);
    },
  };
  return motion;
};

/** The motion of a stepper that may be held down to its lowest value. */
export const MOTION = motionOf(() => undefined);
