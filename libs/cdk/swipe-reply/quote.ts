import { directionOf, reducesMotion } from "../gestures/index.tsx";

const FLUID = "cubic-bezier(0.32, 0.72, 0, 1)";
const SOFT = "cubic-bezier(0.2, 0, 0, 1)";
/** An arrow from longer ago has nothing to do with the box that opens now, in milliseconds. */
const FRESH = 600;

/** The arrow of the message that was answered last. */
interface LeftArrow {
  /** Where the arrow was when the message was let go. */
  place: DOMRect;
  /** When that was, to forget it after a while. */
  time: number;
}

/** Runs on every box that is on its way. */
const moving = new WeakMap<HTMLElement, Animation[]>();
let lastArrow: LeftArrow | undefined;

/** Remembers where the arrow of a message is at this moment. */
export function leaveFrom(arrow: HTMLElement | null): void {
  const isSeen = arrow && Number(getComputedStyle(arrow).opacity) > 0;
  lastArrow = isSeen ? { place: arrow.getBoundingClientRect(), time: performance.now() } : undefined;
}

/**
 * Opens or closes the box `[data-reply-quote]`. Call it after the box has its final size (`0` high when closed). Its first child
 * is laid out against the bottom edge; `[data-reply-quote-icon]` and `[data-reply-quote-text]` in it arrive one after the other.
 *
 * @param before height of the box before the change, in px. A box that is still on its way starts from where it is.
 * @returns its final height, for the next call: right after this one the box has the height of its first frame.
 */
export function moveQuote(box: HTMLElement, isOpen: boolean, before: number): number {
  const running = (moving.get(box) ?? []).filter((animation) => animation.playState === "running");
  const isUnderWay = running.length > 0;
  const restingOpacity = isOpen ? 0 : 1;
  const opacity = isUnderWay ? Number(getComputedStyle(box).opacity) : restingOpacity;
  const from = isUnderWay ? box.offsetHeight : before;
  for (const animation of running) animation.cancel();
  const height = box.offsetHeight;
  if (reducesMotion()) return height;

  const arrow = takeArrow();
  if (height !== from) moving.set(box, resizeBox(box, isOpen, { from, to: height, opacity }));
  if (!isOpen) return height;
  const icon = box.querySelector<HTMLElement>("[data-reply-quote-icon]");
  const text = box.querySelector<HTMLElement>("[data-reply-quote-text]");
  if (icon && arrow) flyArrow(icon, arrow);
  if (text) slideIn(text, directionOf(box), from ? 0 : 90);
  return height;
}

/** Gives the arrow that was left a moment ago, once. */
function takeArrow(): DOMRect | undefined {
  const arrow = lastArrow;
  lastArrow = undefined;
  return arrow && performance.now() - arrow.time < FRESH ? arrow.place : undefined;
}

/** How a box looks before it moves, and how high it will be. */
interface BoxChange {
  /** Height at the start, in pixels. */
  from: number;
  /** Height at the end, in pixels. */
  to: number;
  /** Opacity at the start, which is not 0 or 1 for a box on its way. */
  opacity: number;
}

/** Moves the height of the box and fades it in or out. */
const resizeBox = (box: HTMLElement, isOpen: boolean, { from, to, opacity }: BoxChange): Animation[] => [
  box.animate([{ height: `${from}px` }, { height: `${to}px` }], {
    duration: isOpen ? 320 : 240,
    easing: FLUID,
  }),
  box.animate(
    [
      { opacity, visibility: "visible" },
      { opacity: isOpen ? 1 : 0, visibility: "visible" },
    ],
    { duration: isOpen ? 180 : 160, easing: SOFT },
  ),
];

/** Lets the icon of the box come from where the arrow of the message was. */
function flyArrow(icon: HTMLElement, from: DOMRect): void {
  // Read with the box still closed by its animation: what is below the box does not move, so neither does its bottom edge.
  const to = icon.getBoundingClientRect();
  const x = from.x + from.width / 2 - to.x - to.width / 2;
  const y = from.y + from.height / 2 - to.y - to.height / 2;
  icon.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }], {
    duration: 420,
    easing: FLUID,
  });
}

/** Lets the words come in from the side where a line starts. */
function slideIn(text: HTMLElement, direction: 1 | -1, delay: number): void {
  text.animate(
    [
      { opacity: 0, transform: `translateX(${-12 * direction}px)` },
      { opacity: 1, transform: "none" },
    ],
    { duration: 320, delay, easing: FLUID, fill: "backwards" },
  );
}
