import { clamp } from "../gestures/index.tsx";
import { cleanAmount, readAmount } from "../money/index.tsx";
import { priceFieldDigits, priceFieldText } from "./field-text.ts";
import type { Uses } from "./modules.ts";
import { TYPED } from "./moves.ts";
import { END_NAMES } from "./parts.ts";
import type { EndIndex } from "./parts.ts";
import { stepFrom } from "./shelf.ts";

/** Typing has paused, so 120 is not first 1 and then 12. */
const PAUSE = 450;
const MAX_LENGTH = 9;

/**
 * Prices that are typed. What is typed always holds: if the other end is in the way, that end opens up instead of correcting
 * anybody.
 */
export function createTyping(uses: Uses<"parts" | "state" | "handles" | "moves" | "words" | "options">) {
  const { handles, moves, options, parts, state, words } = uses;
  let pause: ReturnType<typeof setTimeout> | undefined;

  /** The field of one end, which has the focus or had it a moment ago. */
  const fieldOf = (end: EndIndex): HTMLInputElement => parts.fields[end]!;
  /** What the field of an end shows for its present price. */
  const goalText = (end: EndIndex): string => priceFieldText(END_NAMES[end]!, state.goal[end], options);

  /** Reads the price in a field. An empty one is an open end. */
  const readPrice = (end: EndIndex): number => {
    const { max, min } = state.shelf;
    const { currency, locale } = options;
    const limits = { digits: priceFieldDigits(options), locale, maxLength: MAX_LENGTH };
    const text = cleanAmount(fieldOf(end).value, limits);
    if (text) return clamp(readAmount(text, currency), min, max);
    return end ? max : min;
  };

  /** Sends one end to a price, and opens the other one when it is in the way. */
  const take = (end: EndIndex, price: number): void => {
    const { goal, isExact, shelf } = state;
    if (end) {
      const isInTheWay = goal[0] > price;
      moves.go([isInTheWay ? shelf.min : goal[0], price], TYPED, [isExact[0] && !isInTheWay, true]);
    } else {
      const isInTheWay = goal[1] < price;
      moves.go([price, isInTheWay ? shelf.max : goal[1]], TYPED, [true, isExact[1] && !isInTheWay]);
    }
  };

  /** Keeps what was there before anybody typed. */
  const begin = (end: EndIndex): void => {
    if (state.editing?.end === end) return;
    state.editing = { end, text: goalText(end), before: state.goal };
  };

  /** Takes what is in the field, if somebody has typed something. */
  const commit = (): void => {
    clearTimeout(pause);
    if (!state.editing) return;
    const { end, text } = state.editing;
    if (fieldOf(end).value !== text) take(end, readPrice(end));
    state.editing.text = goalText(end);
  };

  /** Writes the present price into the field and selects it, ready for the next one. */
  const rewrite = (end: EndIndex): void => {
    const field = fieldOf(end);
    field.value = state.editing!.text = goalText(end);
    field.select();
  };

  /** Takes the price. On a phone this closes the keyboard, so that the graph can be seen. */
  const onEnter = (end: EndIndex, event: KeyboardEvent): void => {
    event.preventDefault();
    commit();
    if (matchMedia("(pointer: coarse)").matches) fieldOf(end).blur();
    else rewrite(end);
  };

  /** Goes back to the range from before. A sheet around it stays open: this Escape was for the price. */
  const onEscape = (end: EndIndex, event: KeyboardEvent): void => {
    const { goal } = state;
    const { before, text } = state.editing!;
    clearTimeout(pause);
    if (fieldOf(end).value === text && before[0] === goal[0] && before[1] === goal[1]) return;
    event.preventDefault();
    event.stopPropagation();
    moves.go(before, TYPED, [true, true]);
    rewrite(end);
  };

  /** Goes one step up or down, from the typed price if there is one. */
  const onArrow = (end: EndIndex, event: KeyboardEvent): void => {
    event.preventDefault();
    clearTimeout(pause);
    const { goal, shelf } = state;
    const price = fieldOf(end).value === state.editing!.text ? goal[end] : readPrice(end);
    const next = stepFrom(price, event.key === "ArrowUp" ? 1 : -1, shelf);
    take(end, clamp(next, shelf.min, shelf.max));
    rewrite(end);
  };

  return {
    /** Takes a key in a field: Enter, Escape or an arrow. */
    press(end: EndIndex, event: KeyboardEvent): void {
      if (event.isComposing) return;
      begin(end);
      if (event.key === "Enter") onEnter(end, event);
      else if (event.key === "Escape") onEscape(end, event);
      else if (event.key === "ArrowUp" || event.key === "ArrowDown") onArrow(end, event);
    },

    /** Notices a typed letter, and takes the price when no other follows. */
    input(end: EndIndex, field: HTMLInputElement): void {
      begin(end);
      // "0" is what an open end shows: typing behind it does not make 035.
      if (/^0\d/.test(field.value)) field.value = field.value.replace(/^0+(?=\d)/, "");
      clearTimeout(pause);
      pause = setTimeout(() => {
        if (state.editing?.end === end && field.value.trim()) commit();
      }, PAUSE);
    },

    /** Selects the price in a field that got the focus. */
    focus(end: EndIndex, field: HTMLInputElement): void {
      begin(end);
      // Its number may still be running: typing would land behind a number on the way.
      if (handles.ends.isMoving && field.value !== state.editing!.text) {
        field.value = state.editing!.text;
        field.select();
      }
      // Safari puts the caret down after this event and would take the selection away.
      setTimeout(() => {
        if (field.ownerDocument.activeElement === field && field.value === state.editing?.text)
          field.select();
      });
    },

    /** Takes the price of a field that lost the focus. From now on we write in it again. */
    leave(): void {
      commit();
      state.editing = undefined;
      words.writeFields();
    },

    /** Forgets a price that waits for the next letter. */
    destroy: (): void => clearTimeout(pause),
  };
}

/** What `createTyping` gives back, for the events of the page. */
export type Typing = ReturnType<typeof createTyping>;
