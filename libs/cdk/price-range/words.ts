import { formatMoney } from "../money/index.tsx";
import { stopTextSwap, swapText } from "../text-transition/index.tsx";
import { priceFieldText } from "./field-text.ts";
import type { Uses } from "./modules.ts";
import { END_NAMES } from "./parts.ts";
import { countProducts, goalValue } from "./range-state.ts";
import { restOf } from "./shelf.ts";

/** The status speaks when the range has been at rest this long. */
const QUIET = 700;

/** Writes all that is said about the range: fields, sliders, the number of products and the status. */
export function createWords(uses: Uses<"parts" | "graph" | "state" | "handles" | "options">) {
  const { graph, handles, options, parts, state } = uses;
  const { root, sliders } = graph;
  let speaking: ReturnType<typeof setTimeout> | undefined;
  let lastCount = countProducts(state, options);

  /** Says how many products there are, or that there are none. */
  const countText = (count: number): string => (count ? options.showText(count) : options.emptyText);

  /** Writes the prices into the fields, while the handles run the steps they pass. */
  const writeFields = (): void => {
    const isRunning = handles.isRunning();
    parts.fields.forEach((field, i) => {
      if (!field || state.editing?.end === i) return;
      const isPassing = isRunning && !state.isExact[i];
      const price = isPassing ? restOf(handles.ends.get()[i]!, state.shelf) : state.goal[i]!;
      const text = priceFieldText(END_NAMES[i]!, price, options);
      if (field.value !== text) field.value = text;
    });
  };

  /** Marks a full and an empty range. Tells whether it became empty, or is not empty any more. */
  const writeMarks = (count: number): boolean => {
    const isFull = goalValue(state).every((price) => price === null);
    const wasEmpty = root.hasAttribute("data-empty");
    root.toggleAttribute("data-full", isFull);
    root.toggleAttribute("data-empty", !count);
    for (const button of parts.clearButtons) button.inert = isFull;
    return wasEmpty !== !count;
  };

  /** Writes how many products there are. Only other words are animated, a number changes at once. */
  const writeCounts = (count: number, isOtherText: boolean): void => {
    const text = countText(count);
    for (const element of parts.counts) {
      if (isOtherText) swapText(element, text, { animation: "status" });
      else if (element.textContent !== text) {
        stopTextSwap(element);
        element.textContent = text;
      }
    }
  };

  /** Gives the range to the form and to the native sliders. */
  const writeInputs = (): void => {
    const { goal } = state;
    const { currency, locale } = options;
    const value = goalValue(state);
    parts.formInputs.forEach((input, i) => {
      if (input) input.value = value[i] === null ? "" : String(value[i]);
    });
    sliders.forEach((slider, i) => {
      const price = value[i] === null ? null : formatMoney(goal[i]!, { currency, locale, trimZeros: true });
      slider.value = String(goal[i]);
      slider.setAttribute("aria-valuetext", options.valueText(END_NAMES[i]!, price));
    });
  };

  return {
    writeFields,

    /** Writes everything for where the handles go, not for what they pass on the way. */
    writeAll(): void {
      const count = countProducts(state, options);
      writeCounts(count, writeMarks(count));
      writeInputs();
      writeFields();
      if (count === lastCount) return;
      lastCount = count;
      options.onCountChange?.(count);
    },

    /** Lets the status say the number of products, once nothing has changed for a moment. */
    speak(): void {
      clearTimeout(speaking);
      speaking = setTimeout(() => {
        const { status } = parts;
        if (!status) return;
        const text = countText(countProducts(state, options));
        if (status.textContent !== text) status.textContent = text;
      }, QUIET);
    },

    /** Keeps a status that is waiting from speaking. */
    destroy: (): void => clearTimeout(speaking),
  };
}

/** What `createWords` gives back, for the modules that change the range. */
export type Words = ReturnType<typeof createWords>;
