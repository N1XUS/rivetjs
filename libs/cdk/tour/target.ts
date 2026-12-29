import { reducesMotion } from "../gestures/index.tsx";

/** A target closer than this to the upper or lower edge of the window is scrolled to. */
const ROOM = 16;
/** The page has stopped when the target stands still for so many frames. */
const STILL_FRAMES = 3;
/** The longest a page may scroll, in milliseconds. */
const LONGEST_SCROLL = 1500;
const CORNERS = [
  "borderTopLeftRadius",
  "borderTopRightRadius",
  "borderBottomRightRadius",
  "borderBottomLeftRadius",
] as const;

/** `true` when a person can see it, or could after scrolling. */
export const canLight = (target: Element | null | undefined): target is Element => {
  if (!target?.isConnected) return false;
  const { width, height } = target.getBoundingClientRect();
  return width > 0 && height > 0 && getComputedStyle(target).visibility !== "hidden";
};

/** Reads the radius of each corner in pixels, from the top left one clockwise. */
export function cornersOf(target: Element, box: DOMRect): number[] {
  const style = getComputedStyle(target);
  return CORNERS.map((corner) => {
    const radius = parseFloat(style[corner]) || 0;
    const isPercent = /^[\d.]+%/.test(style[corner]);
    return isPercent ? radius * (box.width / 100) : radius;
  });
}

/** Where a target will be, and whether the page is on its way there. */
interface Arrival {
  /** The box of the target once the page has scrolled. */
  box: DOMRect;
  /** The page scrolls smoothly from now on. */
  isScrolling: boolean;
}

/** Scrolls to a target that is out of sight and tells at once where it will be. */
export function bringIntoView(target: Element): Arrival {
  const { innerWidth, innerHeight } = target.ownerDocument.defaultView!;
  const box = target.getBoundingClientRect();
  const isBetween = box.top >= ROOM && box.bottom <= innerHeight - ROOM;
  const isSeen = isBetween && box.left >= 0 && box.right <= innerWidth;
  const scrollers = scrollersOf(target);
  if (isSeen && scrollers.length < 2) return { box, isScrolling: false };

  const before = scrollers.map(placeOf);
  const block = isSeen ? "nearest" : "center";
  target.scrollIntoView({ block, inline: "nearest", behavior: "instant" });
  const goal = target.getBoundingClientRect();
  if (reducesMotion()) return { box: goal, isScrolling: false };

  // Nothing is painted in between: back to where it was, and there again so that a person can follow.
  let isScrolling = false;
  scrollers.forEach((scroller, i) => {
    const start = before[i]!;
    const end = placeOf(scroller);
    if (end.left === start.left && end.top === start.top) return;
    scroller.scrollTo({ ...start, behavior: "instant" });
    scroller.scrollTo({ ...end, behavior: "smooth" });
    isScrolling = true;
  });
  return { box: goal, isScrolling };
}

/** How far an element is scrolled, to bring it back there. */
const placeOf = ({ scrollLeft, scrollTop }: Element) => ({ left: scrollLeft, top: scrollTop });

/** Finds everything that scrolls around an element, the page last. */
function scrollersOf(element: Element): Element[] {
  const { body, documentElement, scrollingElement } = element.ownerDocument;
  const found: Element[] = [];
  for (let node = element.parentElement; node; node = node.parentElement) {
    const isPage = node === body || node === documentElement;
    if (!isPage && hasMoreThanItShows(node)) found.push(node);
  }
  if (scrollingElement) found.push(scrollingElement);
  return found;
}

/** Tells whether the content of an element is larger than the element. */
const hasMoreThanItShows = (element: Element): boolean =>
  element.scrollHeight > element.clientHeight || element.scrollWidth > element.clientWidth;

/** Waits until the page stands still, then calls back with the place of the target. Returns a way to stop waiting. */
export function whenStill(target: Element, onStill: (box: DOMRect) => void): () => void {
  const startedAt = performance.now();
  let seen = target.getBoundingClientRect();
  let stillFrames = 0;
  let frame = requestAnimationFrame(check);

  /** Compares the place of the target with the one a frame ago. */
  function check(): void {
    const box = target.getBoundingClientRect();
    stillFrames = box.top === seen.top && box.left === seen.left ? stillFrames + 1 : 0;
    seen = box;
    const isMoving = stillFrames < STILL_FRAMES && performance.now() - startedAt < LONGEST_SCROLL;
    if (isMoving) frame = requestAnimationFrame(check);
    else onStill(box);
  }
  return () => cancelAnimationFrame(frame);
}
