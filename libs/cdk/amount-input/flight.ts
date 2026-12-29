import { clamp, springValue } from "../gestures/index.tsx";
import type { AmountParts } from "./parts.ts";

/** The button closes to a circle while it waits, and opens again. */
const CLOSE = { stiffness: 260, damping: 27 };
const OPEN = { stiffness: 260, damping: 26 };
/** The circle rises as the mark, and comes back down as the button. */
const RISE = { stiffness: 210, damping: 21 };
const FALL = { stiffness: 380, damping: 36 };
/** The number sinks under the mark, and comes back up. */
const SINK = { stiffness: 230, damping: 27 };
const SURFACE = { stiffness: 260, damping: 30 };

const MARK_GROWTH = 0.23;
const NUMBER_SHRINK = 0.25;
/** Room above the mark, between mark and number, and between number and words. */
const GAPS = { top: 8, mark: 20, words: 12 };

/**
 * Moves the button and the number after a press on Send. The number never leaves: what stands under the mark is the one that was
 * typed. Transforms only, because Safari draws a clip late.
 */
export function createFlight(root: HTMLElement, parts: AmountParts) {
  let moving = readMoving(parts);
  /** How far the mark goes up and the number goes down, in pixels. */
  let ways = { mark: 0, number: 0 };

  const mark = springValue(0, {
    precision: 0.002,
    pose: (at) => {
      const { button } = moving;
      const transform = at ? `translate3d(0, ${at * ways.mark}px, 0) scale(${1 + at * MARK_GROWTH})` : "none";
      return button ? [[button, { transform }]] : [];
    },
  });
  const number = springValue(0, {
    precision: 0.002,
    pose: (at) => {
      const { value } = moving;
      const transform = at
        ? `translate3d(0, ${at * ways.number}px, 0) scale(${1 - at * NUMBER_SHRINK})`
        : "none";
      return value ? [[value, { transform }]] : [];
    },
  });
  /** The outer frame cuts one end of the button, the inner one the other end: a circle is left. */
  const circle = springValue(0, {
    precision: 0.004,
    pose: (at) => {
      const cut = clamp(at, 0, 1) * moving.cut;
      return moving.frames.map((frame, i) => {
        const x = i === 1 ? -2 * cut : cut;
        return [frame, { transform: cut ? `translateX(${x}px)` : "none" }] as const;
      });
    },
  });

  /** Finds the places of mark, number and words: one group, in the middle between the number's space and the last button. */
  const measure = (): void => {
    const { doneButton, halo, number: text, result, sendButton: button, value } = parts;
    if (!button) return;
    const start = value ? topInside(root, value) : 0;
    const markHeight = button.offsetHeight * (1 + MARK_GROWTH);
    const numberHeight = value?.offsetHeight && text ? text.offsetHeight * (1 - NUMBER_SHRINK) : 0;
    const wordsHeight = result?.offsetHeight ?? 0;
    const groupHeight = markHeight + GAPS.mark + numberHeight + GAPS.words + wordsHeight;
    const room = topInside(root, doneButton ?? button) - start;

    const markTop = start + Math.max(GAPS.top, (room - groupHeight) / 2);
    const markMiddle = markTop + markHeight / 2;
    const numberTop = markTop + markHeight + GAPS.mark;
    ways = {
      mark: markMiddle - (topInside(root, button) + button.offsetHeight / 2),
      number: numberTop + numberHeight / 2 - (start + (value?.offsetHeight ?? 0) / 2),
    };
    if (result) result.style.top = `${numberTop + numberHeight + GAPS.words}px`;
    if (halo) halo.style.top = `${markMiddle}px`;
  };

  return {
    measure,

    /** Closes the button to the circle that waits for an answer. */
    closeToCircle(): void {
      moving = readMoving(parts);
      if (moving.frames.length) circle.to(1, CLOSE);
    },

    /** Lets the circle rise as the mark while the number sinks under it. Call `measure` before. */
    showMark(): void {
      moving = readMoving(parts);
      mark.to(1, RISE);
      number.to(1, SINK);
    },

    /** Lets the mark come back down, and the number come back up. */
    hideMark(): void {
      moving = readMoving(parts);
      mark.to(0, FALL);
      number.to(0, SURFACE);
    },

    /** Opens the circle to the whole button again. */
    openToButton(onRest: () => void): void {
      moving = readMoving(parts);
      circle.to(0, { ...OPEN, onRest });
    },

    /** Puts everything to its new place at once, after the width of the page changed. */
    replace(isMarkShown: boolean): void {
      moving = readMoving(parts);
      if (!moving.frames.length) return;
      circle.set(1);
      if (!isMarkShown) return;
      measure();
      mark.set(1);
      number.set(1);
    },

    /** Removes the transforms once everything is back at its place. */
    clearStyles(): void {
      const { button, frames, value } = readMoving(parts);
      for (const element of [...frames, button, value]) element?.style.removeProperty("transform");
    },

    /** Stops all three motions where they are. */
    destroy(): void {
      for (const spring of [mark, circle, number]) spring.stop();
    },
  };
}

/** The elements in motion, looked up when a motion starts and not at every picture. */
interface Moving {
  /** The button that becomes the mark. */
  button: HTMLElement | null;
  /** The space of the number, which sinks and comes back. */
  value: HTMLElement | null;
  /** The boxes that cut the button to a circle. */
  frames: HTMLElement[];
  /** How far each end is cut until a circle is left, in pixels. */
  cut: number;
}

/** Looks up what moves, and measures how much of the button has to go. */
function readMoving({ frames, sendButton, value }: AmountParts): Moving {
  const [outer] = frames;
  const cut = outer ? Math.max(0, (outer.offsetWidth - outer.offsetHeight) / 2) : 0;
  return { button: sendButton, value, frames, cut };
}

/** Top edge inside the root as it is laid out, wherever the markup puts a positioned wrapper. */
function topInside(root: HTMLElement, element: HTMLElement): number {
  let top = 0;
  let at: HTMLElement | null = element;
  while (at && at !== root && root.contains(at)) {
    top += at.offsetTop;
    at = at.offsetParent as HTMLElement | null;
  }
  return top;
}
