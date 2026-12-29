import { reducesMotion } from "../gestures/index.tsx";

/** So many places get their digit with each step. */
const PACE = 0.7;
/** Milliseconds from one step to the next. */
const STEP = 24;

const timers = new WeakMap<Element, ReturnType<typeof setInterval>>();

/**
 * Writes `text` into `element` (which holds the text alone). Its digits run first and settle from left to right; everything else is
 * there at once, so the text has its final length from the first step on. A second call replaces the first. `isInstant` writes the text
 * and nothing more, for example to hide it again.
 */
export function settleDigits(element: Element, text: string, isInstant = reducesMotion()): void {
  stop(element);
  if (isInstant) {
    element.textContent = text;
    return;
  }
  let settled = 0;
  /** Writes the next picture, and stops when all digits are in their places. */
  const step = (): void => {
    element.textContent = runningText(text, settled);
    if (settled >= text.length || !element.isConnected) stop(element);
    settled += PACE;
  };
  timers.set(element, setInterval(step, STEP));
  step();
}

/** Stops the digits of an element, if they are running. */
function stop(element: Element): void {
  clearInterval(timers.get(element));
  timers.delete(element);
}

/** Puts any digit where the right one has not settled yet. */
const runningText = (text: string, settled: number): string =>
  Array.from(text, (char, i) => (i < settled || !/\d/.test(char) ? char : anyDigit())).join("");

/** Gives a digit from 0 to 9 by chance. */
const anyDigit = (): string => String(Math.floor(Math.random() * 10));
