import { clamp, directionOf, samplesDuration, springCurve } from "../gestures/index.tsx";

/** Space the bar needs above a message, else it goes below. */
const ROOM = 66;
/** The bar stays this far away from the edges of the list, in pixels. */
const MARGIN = 8;
const GROW = { stiffness: 420, damping: 24 };
/** The icons swing a little further than the bar. */
const POP = { stiffness: 420, damping: 18 };
const FIRST_ICON = 50;
const NEXT_ICON = 36;
const LEAVE = { duration: 140, easing: "cubic-bezier(0.2, 0, 0, 1)", fill: "forwards" } as const;

/** What cuts off a message, in pixels of the window. */
interface Bounds {
  /** Upper edge of what can be seen. */
  top: number;
  /** Left edge of what can be seen. */
  left: number;
  /** Right edge of what can be seen. */
  right: number;
}

/** Makes a bar usable that was still leaving: when it is opened again, the same one comes back. */
export function comeBack(bar: HTMLElement, buttons: readonly HTMLElement[]): void {
  bar.inert = false;
  for (const animation of bar.getAnimations()) animation.cancel();
  for (const button of buttons) button.style.transform = button.style.visibility = "";
}

/** Puts the bar above the message, or below when there is no room. It grows out of the finger at `pressed`. */
export function placeBar(message: HTMLElement, bar: HTMLElement, pressed: number | undefined): void {
  const box = message.getBoundingClientRect();
  const limits = boundsOf(message);
  const width = bar.offsetWidth;
  const isBelow = box.top - limits.top < ROOM;
  const isAtRight = (bar.dataset.side === "end") === (directionOf(message) === 1);
  const first = limits.left + MARGIN;
  const last = Math.max(first, limits.right - width - MARGIN);
  const left = clamp(isAtRight ? box.right - width : box.left, first, last);
  const growsFrom = clamp((pressed ?? left + width / 2) - left, 20, width - 20);
  Object.assign(bar.style, {
    left: `${left - box.left}px`,
    right: "auto",
    top: isBelow ? "calc(100% + 8px)" : "auto",
    bottom: isBelow ? "auto" : "calc(100% + 8px)",
    transformOrigin: `${growsFrom}px ${isBelow ? "0" : "100%"}`,
  });
}

/** Finds what cuts the message off: the scroll container, else the window. */
function boundsOf(element: HTMLElement): Bounds {
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    if (!/auto|scroll/.test(getComputedStyle(parent).overflowY)) continue;
    const { top, left, right } = parent.getBoundingClientRect();
    return { top: Math.max(0, top), left, right };
  }
  return { top: 0, left: 0, right: element.ownerDocument.documentElement.clientWidth };
}

/** Lets the bar grow, and its icons pop up one after the other. */
export function enterBar(bar: HTMLElement, icons: readonly (HTMLElement | SVGElement)[]): void {
  const growth = springCurve(GROW.stiffness, GROW.damping);
  bar.animate(
    growth.map((share) => ({ opacity: Math.min(1, share * 2.5), transform: `scale(${0.6 + 0.4 * share})` })),
    { duration: samplesDuration(growth) },
  );
  const bounce = springCurve(POP.stiffness, POP.damping);
  const frames = bounce.map((share) => ({
    opacity: clamp(share * 2, 0, 1),
    transform: `translateY(${18 * (1 - share)}px) scale(${0.5 + 0.5 * share})`,
  }));
  const duration = samplesDuration(bounce);
  icons.forEach((icon, i) =>
    icon.animate(frames, { duration, delay: FIRST_ICON + i * NEXT_ICON, fill: "backwards" }),
  );
}

/** Lets the bar fade out, and calls `onGone` when nothing of it is seen any more. */
export function leaveBar(bar: HTMLElement, onGone: () => void): void {
  bar.inert = true;
  bar.animate([{}, { opacity: 0, transform: "scale(0.92)" }], LEAVE).onfinish = onGone;
}
