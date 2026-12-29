import { writeText } from "../text-transition/stage.ts";
import { gearedDigits } from "./digits.ts";
import type { GearedDigits } from "./digits.ts";
import { rulerSteps, rulerValue } from "./scale.ts";
import type { RulerSliderOptions } from "./types.ts";

/** The number that goes with the ruler, if the app shows one. */
export interface RulerNumber {
  /** Looks the number up. It may have come, or been replaced, since the last time. */
  find: () => void;
  /** Turns its digits to a place on the ruler, in marks. */
  show: (position: number) => void;
  /** Leaves only the text, when the ruler stands. */
  rest: () => void;
  /** Writes the value of a mark at once. */
  write: (index: number) => void;
}

/** Finds the number of a ruler and turns its digits. */
export function createRulerNumber(root: HTMLElement, options: RulerSliderOptions): RulerNumber {
  let number: HTMLElement | null = null;
  let digits: GearedDigits | undefined;
  /** What the number says at a mark. */
  const textAt = (index: number): string => options.formatValue(rulerValue(index, options));

  const self: RulerNumber = {
    find() {
      const next = root.querySelector<HTMLElement>("[data-ruler-number]");
      if (next === number) return;
      digits?.close();
      number = next;
      const group = next && groupOf(next, root);
      digits =
        next && group ? gearedDigits(next, group, { steps: () => rulerSteps(options), textAt }) : undefined;
    },
    show: (position) => digits?.show(position),
    rest: () => digits?.close(),
    write(index) {
      if (number) writeText(number, textAt(index));
    },
  };
  return self;
}

/** What keeps its middle while the number gets longer: the line of the value, else the parent, but never the root. */
const groupOf = (number: HTMLElement, root: HTMLElement): HTMLElement | null => {
  const parent = number.parentElement;
  if (!parent) return null;
  return number.closest<HTMLElement>("[data-ruler-value]") ?? (parent === root ? number : parent);
};
