// Digits that run until their place is reached, left to right. The text has its final length from the first step on.
import { reducesMotion } from "../gestures/index.tsx";

const timers = new WeakMap<Element, ReturnType<typeof setInterval>>();
/** Places that settle per step, and ms per step. */
const PACE = 0.7;
const STEP = 24;

/**
 * Writes `text` into `element` (which holds the text alone). Its digits run first and settle from left to right; everything else is
 * there at once. A second call replaces the first. `isInstant` writes the text and nothing more, for example to hide it again.
 */
export function settleDigits(element: Element, text: string, isInstant = reducesMotion()): void {
  clearInterval(timers.get(element));
  timers.delete(element);
  if (isInstant) {
    element.textContent = text;
    return;
  }
  let settled = 0;
  const step = (): void => {
    element.textContent = Array.from(text, (char, i) => (i < settled || !/\d/.test(char) ? char : String(Math.floor(Math.random() * 10)))).join("");
    if (settled >= text.length || !element.isConnected) {
      clearInterval(timers.get(element));
      timers.delete(element);
    }
    settled += PACE;
  };
  timers.set(element, setInterval(step, STEP));
  step();
}
