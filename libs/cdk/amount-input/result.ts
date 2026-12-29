import { animateAfter, reducesMotion } from "../gestures/index.tsx";
import { decimalSign, formatMoney } from "../money/index.tsx";
import { rollNumber, stopNumberRoll } from "../text-transition/index.tsx";
import { fadeUp } from "./fade-up.ts";
import type { AmountParts } from "./parts.ts";
import type { AmountInputOptions } from "./types.ts";

const FIRST_LINE = 170;
const NEXT_LINE = 60;
const LINE_DISTANCE = 10;
/** The mark has landed: now the ring spreads, and the balance changes with it. */
const RING_DELAY = 410;
const RING = 620;
const BALANCE_DELAY = 420;
const NEXT_DIGIT = 34;

/** The balance around one sending, `undefined` when the app has none. */
export interface BalanceChange {
  /** What there was when somebody pressed Send. */
  before: number | undefined;
  /** What is left after the amount is gone. */
  after: number | undefined;
}

/** Shows what stands under the sent amount: the words and the new balance. */
export function createResult(parts: AmountParts, options: AmountInputOptions) {
  return {
    /** Writes the balance from before, so that it can roll to the new one. */
    prepare({ before }: BalanceChange): void {
      const { balanceLeft } = parts;
      if (!balanceLeft) return;
      stopNumberRoll(balanceLeft);
      balanceLeft.textContent = before === undefined ? "" : formatMoney(before, options);
    },

    /** Spreads the ring, brings the words line by line and rolls the balance. */
    appear({ before, after }: BalanceChange): void {
      const { balanceLeft, halo, result } = parts;
      spreadRing(halo);
      [...(result?.children ?? [])].forEach((line, i) =>
        fadeUp(line, LINE_DISTANCE, FIRST_LINE + i * NEXT_LINE),
      );
      if (!balanceLeft || after === undefined) return;
      rollNumber(balanceLeft, formatMoney(after, options), {
        motion: "step",
        delay: BALANCE_DELAY,
        stagger: NEXT_DIGIT,
        decimal: decimalSign(options.locale),
        value: after,
        previousValue: before,
      });
    },

    /** Stops the digits of the balance where they are. */
    destroy(): void {
      if (parts.balanceLeft) stopNumberRoll(parts.balanceLeft);
    },
  };
}

/** Lets a ring spread from the mark and fade. It is not seen before it starts. */
function spreadRing(halo: HTMLElement | null): void {
  if (!halo?.animate || reducesMotion()) return;
  const frames = [
    { opacity: 0, transform: "scale(1)" },
    { opacity: 0.28, transform: "scale(1)", offset: 0, easing: "cubic-bezier(0.2, 0.6, 0.3, 1)" },
    { opacity: 0, transform: "scale(2.1)" },
  ];
  animateAfter(halo, RING_DELAY, frames, { duration: RING });
}
