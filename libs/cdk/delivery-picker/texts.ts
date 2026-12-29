import {
  rollNumber,
  stopNumberRoll,
  stopTextSwap,
  swapText,
  TEXT_ANIMATIONS,
} from "../text-transition/index.tsx";
import type { Turns } from "./turns.ts";
import type { DeliveryPickerOptions } from "./types.ts";

/** Writes the words and prices of a picker, see `createTexts`. */
export type DeliveryTexts = ReturnType<typeof createTexts>;

/** When a text changes, and how. */
interface Timing {
  /** How many ms to wait before the text changes. */
  wait: number;
  /** The text as a number, when its digits shall roll. */
  amount?: number;
}

/** Changes texts letter by letter. It knows what each element is about to show, also while that still waits. */
export function createTexts(options: DeliveryPickerOptions, turns: Turns) {
  const written = new WeakMap<Element, string>();

  /** Tells whether an element shows a text or is about to. One that is missing has nothing to change. */
  const isShown = (element: HTMLElement | null, text: string): boolean =>
    !element || isSameText(written.get(element) ?? element.textContent, text);

  /** Rolls the digits of an amount, or swaps the words when one side has no digits. */
  const change = (element: HTMLElement, text: string, amount: number | undefined): void => {
    const isNumber = amount !== undefined && /\d/.test(text) && /\d/.test(element.textContent ?? "");
    if (isNumber) {
      stopTextSwap(element);
      rollNumber(element, text, { value: amount, motion: "step", decimal: options.decimal });
    } else {
      stopNumberRoll(element);
      swapText(element, text, { animation: "status" });
    }
  };

  return {
    isShown,

    /** Changes a text when its turn comes, unless it is shown already. */
    write(element: HTMLElement | null, text: string, { wait, amount }: Timing): void {
      if (!element || isShown(element, text)) return;
      written.set(element, text);
      turns.run(element, wait, () => change(element, text, amount));
    },

    /** Swaps the letters after `delay` ms, but gives the element the size of the new text at once. */
    swap(element: HTMLElement, text: string, delay: number): void {
      written.set(element, text);
      swapText(element, text, { animation: { ...TEXT_ANIMATIONS.status, delay } });
    },

    /** Puts a text into an element nobody sees yet, without motion. */
    put(element: HTMLElement, text: string): void {
      written.set(element, text);
      stopTextSwap(element);
      element.textContent = text;
    },
  };
}

/** Compares two texts without their spaces: a server and a browser may put different ones into a time or an amount. */
export const isSameText = (one: string | null | undefined, other: string | null | undefined): boolean =>
  (one ?? "").replace(/\s/g, "") === (other ?? "").replace(/\s/g, "");
