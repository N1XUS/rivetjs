import { rulerSteps, rulerValue, type RulerRange } from "../ruler-slider/scale.ts";

export {
  rulerIndex as dialIndex,
  rulerSteps as dialSteps,
  rulerValue as dialValue,
} from "../ruler-slider/scale.ts";

/** The scale of a dial: its `min`, `max` and `step`. */
export type DialRange = RulerRange;

/** Degrees from the first mark to the last. The gap is at the bottom. */
export const SWEEP = 300;
/** More marks than this stand too close to be told apart. */
const MOST_MARKS = 75;
/** How far to both sides of the pointer marks grow, in degrees. */
const SPREAD = 12;

/** Degrees from the first mark for a step. */
export const dialAngle = (index: number, range: DialRange): number =>
  (SWEEP * index) / Math.max(1, rulerSteps(range));

/** How many steps are between two marks when nobody says: 1, 2, 5, 10, 20, 50 … */
export const dialStepsPerMark = (range: DialRange): number => {
  const steps = rulerSteps(range);
  for (let size = 1; ; size *= 10)
    for (const n of [1, 2, 5]) if (steps / (n * size) <= MOST_MARKS) return n * size;
};

/** A mark on the scale of the dial, as the server and the browser draw it. */
export interface DialMark {
  /** Which step it stands for, from `min` on. */
  index: number;
  /** The value of that step. */
  value: number;
  /** Degrees from the first mark, clockwise. */
  angle: number;
  /** Whether it is long and has a label. */
  isMajor: boolean;
  /** Whether it stands halfway between two labels. */
  isMiddle: boolean;
}

/** Every mark of the scale. Each `labelEvery`-th one is long and has a label. */
export function dialMarks(
  range: DialRange,
  stepsPerMark = dialStepsPerMark(range),
  labelEvery = 10,
): DialMark[] {
  const marks: DialMark[] = [];
  const every = Math.max(1, Math.round(stepsPerMark));
  for (let index = 0, n = 0; index <= rulerSteps(range); index += every, n++)
    marks.push({
      index,
      value: rulerValue(index, range),
      angle: dialAngle(index, range),
      isMajor: n % labelEvery === 0,
      isMiddle: n % labelEvery === labelEvery / 2,
    });
  return marks;
}

/** How near the pointer is to a mark: `1` right at it, `0` far from it. */
export const markNear = (angle: number, pointer: number): number =>
  Math.exp(-(((angle - pointer) / SPREAD) ** 2));

/** `1` when the pointer has passed the mark; the one it is coming to fills up on the way. `gap`: degrees between two marks. */
export const markLit = (angle: number, pointer: number, gap: number): number =>
  pointer > 0.1 ? Math.min(1, Math.max(0, (pointer - angle) / gap + 1)) : 0;

/** A formatted number, spread over places that never move. */
export interface DialDigits {
  /** The digits from left to right, `""` for a place that is empty. */
  whole: string[];
  /** The decimals with their separator. */
  small: string;
}

/** Spreads a formatted number over at least `places` places, filled from the right. Decimals (as many as `step` has) go apart. */
export function dialDigits(text: string, range: DialRange, places = 0): DialDigits {
  const decimals = String(range.step).split(".")[1]?.length ?? 0;
  const split = decimals ? new RegExp(`^(.*\\p{Nd})(\\P{Nd}\\p{Nd}{${decimals}})$`, "u").exec(text) : null;
  const whole = [...(split?.[1] ?? text)];
  while (whole.length < places) whole.unshift("");
  return { whole, small: split?.[2] ?? "" };
}

/** Whether half a place is enough for a character, as for a colon or a comma. */
export const isNarrow = (char: string): boolean => /^[^\p{Nd}\p{L}+\-−%]$/u.test(char);
