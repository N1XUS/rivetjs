import type { CardMotion } from "./let-go.ts";

/** Two scroll events further apart than this say nothing about a speed, in ms. */
const LONGEST_GAP = 90;
/** Slower than this the scroll just stops, in pixels per second. */
const SLOWEST = -250;

const TOUCHES = ["touchstart", "touchend", "touchcancel"] as const;

/** One scroll event, to know how fast the next one is. */
interface ScrollMoment {
  /** The scroll position, in pixels. */
  top: number;
  /** When it was, in ms. */
  time: number;
  /** How fast it went, in pixels per second; 0 when somebody else moved it. */
  speed: number;
}

/**
 * Follows the browser's own scroll. When its momentum reaches the resting place, the speed goes into a small swing of the card instead
 * of stopping dead. Returns the way to let go.
 */
export function attachScroll(motion: CardMotion): () => void {
  const { parts, place, positions, refresh } = motion;
  const { view, title } = parts;
  let isTouched = false;
  let last: ScrollMoment = { top: view.scrollTop, time: 0, speed: 0 };

  /** Tells whether the browser alone moves the scroll. */
  const isFree = (): boolean => !(place.isMoving() || place.isFront() || refresh.isBusy() || isTouched);

  /** Lets the card swing when the scroll has just run into its top. */
  const swing = (top: number, gap: number): void => {
    const hasArrived = top <= 0 && last.top > 0 && gap < LONGEST_GAP && last.speed < SLOWEST;
    if (hasArrived && !place.isMoving()) place.fly(0, Math.max(-950, last.speed * 0.7));
  };

  /** Takes one event of the scroll. */
  const scroll = (): void => {
    const top = view.scrollTop;
    const time = performance.now();
    const gap = time - last.time;
    place.report();
    let speed = 0;
    if (isFree()) {
      positions.arrive();
      swing(top, gap);
      if (gap > 0 && gap < LONGEST_GAP) speed = ((top - last.top) / gap) * 1000;
    }
    last = { top, time, speed };
    positions.arrive();
  };

  /** Knows whether a finger is on the view. One on the title does not end a flight, it presses the button. */
  const touch = (event: TouchEvent): void => {
    isTouched = event.touches.length > 0;
    const isOnTitle = title?.contains(event.target as Node);
    if (event.type === "touchstart" && !isOnTitle) place.yieldToScroll();
  };

  view.addEventListener("scroll", scroll, { passive: true });
  for (const name of TOUCHES) view.addEventListener(name, touch, { passive: true });
  return () => {
    view.removeEventListener("scroll", scroll);
    for (const name of TOUCHES) view.removeEventListener(name, touch);
  };
}
