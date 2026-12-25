// A finger that scrolls belongs to the browser: the pointer is cancelled, but its touch goes on. When what it scrolls comes to its top under it,
// the way from there on is a pull, as in the lists of a phone. The browser's own rubber band is off meanwhile.
// Back up again: Safari scrolls on exactly where the scroll came to its top, so nothing has to be stopped. Chrome scrolls as soon as the finger
// turns round, so there the scroller is locked while it is pulled; it takes that and the way back within the same touch.
import { isIOS } from "../platform/index.ts";

export interface PullOnOptions {
  /** What scrolls. */
  scroller: Element;
  /** `false`: nothing happens on this move. `isPulling`: the pull has begun already. */
  canPull(isPulling: boolean): boolean;
  onStart(): void;
  /** How far the finger is past the place where the scroll came to its top, in px: always more than 0. */
  onMove(distance: number): void;
  /** Back at that place: the scroll goes on. */
  onBack(): void;
  /** Lifted, or taken away, while it pulled. `velocity` in px per second, down is positive. */
  onEnd(isCancelled: boolean, velocity: number): void;
}

/** No rubber band; locked, and a scroll bar that takes room keeps it. */
const HOLD = [
  ["overscroll-behavior-y", "none"],
  ["overflow-y", "hidden"],
  ["scrollbar-gutter", "stable"],
] as const;
const ENDS = ["touchend", "touchcancel", "touchstart"];
/** A finger that went up this far scrolls. */
const SLACK = 10;

/** Pulled over its lower end. A list that is too short to scroll is that as soon as the finger goes up. */
const isBeyond = (element: Element): boolean => {
  const page = element.ownerDocument.scrollingElement;
  const height = element === page ? Math.max(element.clientHeight, innerHeight) : element.clientHeight;
  return element.scrollTop > Math.max(0, element.scrollHeight - height) + 1;
};

/** What between `target` and `scroller`, itself included, can still go up: that goes first. */
export const scrolledIn = (target: EventTarget | null, scroller: Element): Element | undefined => {
  for (let element = target as Element | null; element; element = element.parentElement) {
    if (element.scrollTop >= 1) return element;
    if (element === scroller) return undefined;
  }
  return scroller.scrollTop >= 1 ? scroller : undefined;
};

/**
 * Listens to the touch of `press` until it ends, for the pull that begins after a scroll. A pull that begins at the top is the work of
 * `attachDrag`. Returns what ends it early.
 */
export function pullOn(press: PointerEvent, options: PullOnOptions): () => void {
  const { scroller } = options;
  const target = press.composedPath()[0] ?? press.target!;
  let last = press.clientY;
  let time = press.timeStamp;
  let speed = 0;
  /** The page had this finger: from now on a pull may begin on the way. */
  let isFree = scrolledIn(target, scroller) !== undefined;
  /** Where the finger will be, or was, when the scroll is at its top. */
  let edge = last;
  let isMine = false;
  let isOver = false;
  let still: HTMLElement | undefined;
  let isLocked = false;
  let was: string[] = [];
  const hold = (element?: Element, lock = false): void => {
    if (element === still && lock === isLocked) return;
    if (still) HOLD.forEach(([name], i) => still!.style.setProperty(name, was[i]!));
    still = element as HTMLElement | undefined;
    isLocked = lock;
    if (!still) return;
    const { style } = still;
    was = HOLD.map(([name]) => style.getPropertyValue(name));
    for (const [name, value] of lock ? HOLD : HOLD.slice(0, 1)) style.setProperty(name, value);
  };
  const finish = (isCancelled: boolean, velocity = 0): void => {
    if (isOver) return;
    isOver = true;
    hold();
    target.removeEventListener("touchmove", onMove);
    for (const type of ENDS) target.removeEventListener(type, onEnd);
    if (isMine) options.onEnd(isCancelled, velocity);
  };
  function onMove(event: Event): void {
    const { touches } = event as TouchEvent;
    const now = touches[0]!.clientY;
    if (touches.length > 1) return finish(true);
    const gap = event.timeStamp - time;
    if (gap > 0) speed = ((now - last) / gap) * 1000;
    time = event.timeStamp;
    if (!options.canPull(isMine)) return void (last = now);
    const scrolled = scrolledIn(target, scroller);
    isFree ||= scrolled !== undefined || now < press.clientY - SLACK;
    if (isFree && !isMine && !scrolled && now > last) {
      isMine = true;
      edge = Math.min(edge, now);
      hold(still ?? scroller, !isIOS());
      options.onStart();
    }
    if (isMine) {
      if (now > edge) {
        if (event.cancelable) event.preventDefault();
        options.onMove(now - edge);
      } else {
        // Back where it began: it scrolls again.
        isMine = false;
        options.onBack();
      }
    }
    if (!isMine) {
      // Safari tells the place of the scroll before this move, Chrome after it.
      edge = (isIOS() ? last : now) + Math.max(0, scrolled?.scrollTop ?? 0);
      // At the lower end the rubber band stays: switched off while it is stretched, Safari leaves the list hanging there.
      const next = still ?? scrolled ?? scroller;
      hold(now > last && !isBeyond(next) ? next : undefined);
    }
    last = now;
  }
  function onEnd(event: Event): void {
    // The `touchstart` of this very press comes after its `pointerdown`.
    if (event.type === "touchstart" && (event as TouchEvent).touches.length < 2) return;
    // A finger that rested before it was lifted throws nothing.
    finish(event.type !== "touchend", event.timeStamp - time < 80 ? speed : 0);
  }
  // On what was pressed: a row that goes away under the finger still hears its touch.
  target.addEventListener("touchmove", onMove, { passive: false });
  for (const type of ENDS) target.addEventListener(type, onEnd, { passive: true });
  return () => finish(true);
}
