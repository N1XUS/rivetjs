import { reducesMotion } from "../gestures/index.tsx";
import { rollNumber, stopNumberRoll, stopTextSwap, swapText } from "../text-transition/index.tsx";
import type { PromoCodeOptions } from "./types.ts";

const NEXT_AMOUNT = 65;
const NEXT_DIGIT = 26;

/** What an amount is about to turn into. */
interface Change {
  /** The text to show, with currency and separators. */
  text: string;
  /** The same as a number, which decides the direction the digits roll. */
  value: number | undefined;
}

/** Changes the amounts of a bill in order, see `createAmounts`. */
export type PromoAmounts = ReturnType<typeof createAmounts>;

/** The amounts that follow from the code. Those of one moment change one after the other, from top to bottom. */
export function createAmounts(options: PromoCodeOptions, isChecking: () => boolean) {
  const waiting = new Map<HTMLElement, Change>();
  const timers = new Map<HTMLElement, ReturnType<typeof setTimeout>>();
  let isQueued = false;
  let startsAt = 0;

  /** Rolls the digits of a number, or swaps the words when one side has no digits. */
  const write = (element: HTMLElement, { text, value }: Change): void => {
    const isNumber = /\d/.test(text) && /\d/.test(element.textContent ?? "");
    if (isNumber) {
      stopTextSwap(element);
      rollNumber(element, text, { value, motion: "step", stagger: NEXT_DIGIT, decimal: options.decimal });
    } else {
      stopNumberRoll(element);
      swapText(element, text, { animation: "status" });
    }
  };

  /** Changes an element after a delay; a newer change replaces the waiting one. */
  const change = (element: HTMLElement, to: Change, delay = 0): void => {
    clearTimeout(timers.get(element));
    timers.delete(element);
    if (delay <= 0 || reducesMotion()) return write(element, to);
    /** Writes the amount when its turn has come. */
    const run = (): void => {
      timers.delete(element);
      write(element, to);
    };
    timers.set(element, setTimeout(run, delay));
  };

  /** Starts all waiting changes, but not before the answer is on the page. */
  const flush = (): void => {
    isQueued = false;
    if (isChecking()) return;
    const wait = Math.max(0, startsAt - performance.now());
    const first = wait ? 1 : 0;
    [...waiting]
      .sort(byPosition)
      .forEach(([element, to], i) => change(element, to, wait + (i + first) * NEXT_AMOUNT));
    waiting.clear();
  };

  /** Collects the changes of one moment, so that they can go in order. */
  const queueFlush = (): void => {
    if (isQueued) return;
    isQueued = true;
    queueMicrotask(flush);
  };

  return {
    change,
    queueFlush,

    /** Adds an amount that changed, unless the page shows it already. */
    add(element: HTMLElement, text: string, value: number): void {
      if (isSameText(element.textContent, text) && !waiting.has(element)) return;
      waiting.set(element, { text, value });
      queueFlush();
    },

    /** Lets the next amounts wait, so that what caused them is seen first. */
    startAfter(delay: number): void {
      startsAt = performance.now() + delay;
    },

    /** Forgets all changes that have not started yet. */
    destroy(): void {
      for (const timer of timers.values()) clearTimeout(timer);
      waiting.clear();
    },
  };
}

/** Compares two texts without their spaces: a server and a browser may put different ones into an amount. */
export const isSameText = (one: string | null | undefined, other: string | null | undefined): boolean =>
  (one ?? "").replace(/\s/g, "") === (other ?? "").replace(/\s/g, "");

/** Sorts elements by their place on the page, from top to bottom. */
const byPosition = ([a]: [HTMLElement, Change], [b]: [HTMLElement, Change]): number =>
  a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
