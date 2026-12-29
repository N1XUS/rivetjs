import {
  animateAfter,
  clamp,
  glide,
  reducesMotion,
  samplesDuration,
  springCurve,
} from "../gestures/index.tsx";
import { stopNumberRoll } from "../text-transition/index.tsx";
import type { PromoAmounts } from "./amounts.ts";
import type { PromoParts } from "./parts.ts";
import type { PromoAccepted, PromoCodeOptions } from "./types.ts";

/** After the answer: first the row comes, then the amounts change. */
const ROW_DELAY = 80;
const AMOUNTS_DELAY = 145;

const RISE = 7;
const MAKE_ROOM = { stiffness: 300, damping: 32 };
const LEAVE = { duration: 110, easing: "cubic-bezier(0.2, 0, 0, 1)", fill: "forwards" } as const;

/** Shows and hides the row in the bill that is there while a code is accepted. */
export function createDiscountRow(parts: PromoParts, amounts: PromoAmounts, options: PromoCodeOptions) {
  let leaving: Animation | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  /** Stops the row on its way out and puts it back. */
  const cancelLeaving = (): void => {
    leaving?.cancel();
    leaving = undefined;
  };

  /** Shows or hides the row while the rows around it glide to their new places. */
  const toggle = (row: HTMLElement, isHidden: boolean): void => {
    const list = row.parentElement;
    const others = ([...(list?.children ?? [])] as HTMLElement[]).filter(
      (other) => other !== row && !other.hidden,
    );
    glide(others, () => (row.hidden = isHidden), { ...MAKE_ROOM, list });
  };

  /** Makes room for the row, then lets it fade in from above. */
  const enter = (row: HTMLElement): void => {
    toggle(row, false);
    if (reducesMotion() || !row.animate) return;
    const samples = springCurve(300, 30);
    const frames = samples.map((at) => ({
      opacity: clamp(at * 1.4 - 0.2, 0, 1),
      transform: `translate3d(0, ${-RISE * (1 - at)}px, 0)`,
    }));
    animateAfter(row, 60, frames, { duration: samplesDuration(samples) });
  };

  return {
    /** Shows the row for this answer, or changes its amount when it is there already. */
    show(code: string, answer: PromoAccepted): void {
      const { discount: row, discountName: name, discountAmount: amount } = parts;
      if (!row) return;
      const isThere = !row.hidden && !leaving;
      const text = discountText(answer, options);
      cancelLeaving();
      if (name) name.textContent = answer.label ?? code;
      if (isThere) {
        if (amount) amounts.change(amount, { text, value: answer.amount });
        return;
      }

      if (amount) {
        stopNumberRoll(amount);
        amount.textContent = text;
      }
      clearTimeout(timer);
      if (reducesMotion()) return enter(row);
      amounts.startAfter(AMOUNTS_DELAY);
      timer = setTimeout(() => enter(row), ROW_DELAY);
    },

    /** Fades the row out, then closes the gap it leaves. */
    hide(): void {
      const { discount: row } = parts;
      clearTimeout(timer);
      amounts.startAfter(0);
      if (!row || row.hidden || leaving) return;
      if (reducesMotion() || !row.animate) return toggle(row, true);
      const animation = row.animate([{}, { opacity: 0, transform: `translate3d(0, ${-RISE}px, 0)` }], LEAVE);
      leaving = animation;
      animation.onfinish = () => {
        if (leaving !== animation) return;
        toggle(row, true);
        cancelLeaving();
      };
    },

    /** Stops the row wherever it is on its way. */
    destroy(): void {
      clearTimeout(timer);
      cancelLeaving();
    },
  };
}

/** Writes what a code takes off, or nothing when the answer has no amount. */
export const discountText = (
  { amount }: PromoAccepted,
  { formatAmount = String }: PromoCodeOptions,
): string => (amount === undefined ? "" : formatAmount(amount));
