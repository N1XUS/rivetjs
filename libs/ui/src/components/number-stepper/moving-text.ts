import { decimalSign, valueWords } from "@rivetjs/cdk/number";
import { canRoll, isInView } from "@rivetjs/cdk/number-field";
import type { NumberFieldState } from "@rivetjs/cdk/number-field";
import { rollNumber, stopNumberRoll } from "@rivetjs/cdk/text-transition";

import { isEditing } from "./editing.ts";

/** What the text of a display depends on. */
interface MovingTextOptions {
  /** The number field around it, `null` outside of one. */
  state: NumberFieldState | null;
  /** Whether a new text moves into its place. */
  isAnimated: boolean;
  /** The value that stands there already. */
  value: number | null;
}

/** Writes the text of a display and moves it into its place. */
export interface MovingText {
  /** Shows the text of a new value. */
  show: (node: HTMLElement, text: string, value: number | null) => void;
  /** Tells that an edit may end with this event: what was typed stands there already and does not move. */
  endEdit: (event: Event) => void;
}

/** Writes a text at once, also in the middle of a roll. */
const write = (node: HTMLElement, text: string): void => {
  stopNumberRoll(node);
  if (node.textContent !== text) node.textContent = text;
};

/**
 * Whether both texts are numbers whose digits can roll. Words come in as a whole, and so does a number after
 * them.
 */
const canDigitsRoll = (node: HTMLElement, text: string, state: NumberFieldState | null): boolean => {
  const before = node.textContent ?? "";
  if (state && valueWords(state)) return false;
  return /\p{Nd}/u.test(text) && /^\P{L}*\p{Nd}/u.test(before) && canRoll(node, [text, before]);
};

/** Lets a text come in as a whole, from below when the value grows. */
const comeIn = (node: HTMLElement, direction: 1 | -1): void => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  node.animate?.([{ opacity: 0, transform: `translateY(${direction * 40}%)` }, {}], {
    duration: 180,
    easing: "cubic-bezier(0.2, 0, 0, 1)",
  });
};

/** Makes the writer for one display. It remembers the last value, to know which way to move. */
export const createMovingText = ({ state, isAnimated, value }: MovingTextOptions): MovingText => {
  let last = value;
  let isTyped = false;
  /** Whether the text has to stand there at once: nobody sees it move, or it changes too fast. */
  const isInstant = (node: HTMLElement): boolean =>
    isTyped || !isAnimated || !!node.closest("[data-counting]") || !isInView(node);
  const moving: MovingText = {
    show(node, text, now) {
      const before = last;
      last = now;
      if (isInstant(node)) return write(node, text);
      if (node.textContent === text) return;
      if (canDigitsRoll(node, text, state)) {
        const decimal = state ? decimalSign(state) : undefined;
        rollNumber(node, text, { value: now ?? 0, previousValue: before ?? 0, motion: "step", decimal });
        return;
      }
      write(node, text);
      comeIn(node, (now ?? 0) < (before ?? 0) ? -1 : 1);
    },
    endEdit(event) {
      if (!isEditing(event)) return;
      isTyped = true;
      setTimeout(() => (isTyped = false));
    },
  };
  return moving;
};
