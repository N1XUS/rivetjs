// `@rivetjs/cdk/search-field/motion`: a search that is cleared. The words leave towards the start and fade; what comes in their place is up to
// the styles: the input has `data-cleared` meanwhile, for an animation of its `::placeholder`.
//
// - The field is empty at once, as always. What leaves is a picture of the old words, laid out by the browser (`twinOf`).
// - A new letter ends it at once: old and new words are never seen together.
import { springValue } from "../gestures/spring.ts";
import { showText, twinOf } from "../input/twin.ts";
import { changesAtOnce } from "../text-transition/stage.ts";

/** `motion` of `SearchField`: called right before a person clears the field. */
export type SearchFieldMotion = (input: HTMLInputElement) => void;

const LEAVE = { stiffness: 1936, damping: 88 };
const WAY = 12;
/** The placeholder has come by then. */
const LONGEST = 600;

const running = new WeakMap<HTMLInputElement, () => void>();

export const moveClearedSearch: SearchFieldMotion = (input) => {
  if (!input.value || changesAtOnce(input)) return;
  const text = input.value;
  const scroll = input.scrollLeft;
  // The app may hold on to the text. The first click of a page changes it a moment later than the others.
  const start = (tries: number): void => {
    if (!input.isConnected) return;
    if (!input.value) leave(input, text, scroll);
    else if (tries && input.value === text) requestAnimationFrame(() => start(tries - 1));
  };
  queueMicrotask(() => start(2));
};

function leave(input: HTMLInputElement, text: string, scroll: number): void {
  running.get(input)?.();
  const twin = twinOf(input, { value: text, scroll });
  showText(twin);
  const way = getComputedStyle(input).direction === "rtl" ? WAY : -WAY;
  const share = springValue(0, {
    precision: 0.01,
    pose: (value) => [[twin, { transform: `translate3d(${(way * value).toFixed(2)}px, 0, 0)`, opacity: Math.max(0, 1 - value) }]],
  });
  const end = (): void => {
    share.stop();
    twin.remove();
    clearTimeout(timer);
    input.removeEventListener("input", end);
    input.removeAttribute("data-cleared");
    if (running.get(input) === end) running.delete(input);
  };
  const timer = setTimeout(end, LONGEST);
  running.set(input, end);
  input.addEventListener("input", end);
  input.setAttribute("data-cleared", "");
  share.to(1, { ...LEAVE, onRest: () => twin.remove() });
}
