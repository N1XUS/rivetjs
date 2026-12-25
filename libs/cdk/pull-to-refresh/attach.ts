// Pull a list down to load it again. Reads its parts by attribute:
//   [data-pull-to-refresh]            the scroll container, or anything inside of one, or a part of the page
//     [data-pull-indicator]           behind the top of the content; gets `--pull-progress`
//     [data-pull-content]             what moves
// The scroll container is looked up on every press: the first one from the root outwards, else the page. Rows that arrive on top
// take the place the indicator had: the rows that were there stay where the eye is and the list slides on from there.
import { attachDrag, clamp, resist, springValue, tick, type Gesture } from "../gestures/index.tsx";
import { pullOn, scrolledIn } from "../gestures/pull-on.ts";

export interface PullToRefreshOptions {
  /** Loads. The indicator stays until the promise settles. */
  onRefresh?: () => unknown;
  /** When the app keeps the state itself: after `onRefresh` the indicator stays as long as this is true. */
  isRefreshing?: boolean;
  isDisabled?: boolean;
  /** No tick in the hand. */
  isSilent?: boolean;
  /** A mouse selects text instead of pulling. Fingers and the wheel still pull. */
  isSelectable?: boolean;
  onRefreshingChange?: (isRefreshing: boolean) => void;
  /** How far the list is pulled: `0` at rest, `1` where letting go loads, more beyond. Also `--pull-progress` on the indicator. */
  onProgress?: (progress: number) => void;
}

export interface PullToRefreshController extends Gesture {
  readonly isRefreshing: boolean;
  /** The same as a pull, for a button or a key. */
  refresh(): void;
  /** Shows or hides the indicator without calling `onRefresh`. */
  setRefreshing(isRefreshing: boolean): void;
}

/** Letting go from here on loads. The ring is full exactly here. */
const ARMED = 56;
/** A resting finger trembles: going back takes this much. */
const SLACK = 10;
/** Where the list waits while it loads. */
const HELD = 60;
/** The list follows at this share of the finger, and slower and slower after `HELD`. */
const SHARE = 0.6;
const BEYOND = 70;
const ROW = "li, [role=listitem], [role=row], article";

const controllers = new WeakMap<HTMLElement, PullToRefreshController>();

const scrollerOf = (root: HTMLElement): Element => {
  const page = root.ownerDocument.scrollingElement ?? root.ownerDocument.documentElement;
  for (let element: HTMLElement | null = root; element && element !== page && element.tagName !== "BODY"; element = element.parentElement)
    if (/auto|scroll/.test(getComputedStyle(element).overflowY)) return element;
  return page;
};

export function attachPullToRefresh(root: HTMLElement, options: PullToRefreshOptions = {}): PullToRefreshController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const content = root.querySelector<HTMLElement>("[data-pull-content]");
  const indicator = root.querySelector<HTMLElement>("[data-pull-indicator]");
  if (!content || !indicator) throw new Error("attachPullToRefresh: the root needs [data-pull-content] and [data-pull-indicator]");

  let scroller: Element = root;
  let isBusy = root.hasAttribute("data-refreshing");
  let isArmed = false;
  let isOver = false;
  let from = 0;

  const y = springValue(isBusy ? HELD : 0, {
    pose: (value) => [
      [content, { transform: `translate3d(0, ${value}px, 0)` }],
      [indicator, { opacity: isBusy ? 1 : clamp(value / 40, 0, 1), transform: `translate3d(0, ${Math.min(0, value - HELD) * 0.5}px, 0)` }],
    ],
    follow: (value) => {
      const progress = Math.max(0, value / ARMED);
      indicator.style.setProperty("--pull-progress", progress.toFixed(3));
      options.onProgress?.(progress);
    },
  });

  /** The first row, what it says, and where it is in the list. */
  let row: Element | null | undefined;
  let text: string | null = null;
  let top = 0;
  const placeOf = (element: Element): number => element.getBoundingClientRect().top - content.getBoundingClientRect().top;
  const arrivals = new MutationObserver(() => {
    // The first change of a list that came from the server may build its rows again: the same row says the same.
    if (row && !row.isConnected) row = [...content.querySelectorAll(ROW)].find((other) => other.textContent === text);
    if (!row) return;
    const now = placeOf(row);
    const added = Math.min(now - top, root.ownerDocument.documentElement.clientHeight);
    top = now;
    // Further down the browser keeps the rows in place by itself.
    if (added < 1 || scroller.scrollTop > 1) return;
    y.set(y.get() - added);
    if (isBusy) y.to(HELD, { velocity: 0 });
    else back(0);
  });

  const rest = (): void => {
    root.removeAttribute("data-pulling");
    arrivals.disconnect();
    // A transform at rest would keep `position: fixed` inside the list from working.
    content.style.transform = indicator.style.transform = indicator.style.opacity = "";
  };
  const back = (velocity?: number): void => y.to(0, { velocity, onRest: rest });
  const arm = (isOn: boolean): void => {
    if (isOn === isArmed) return;
    isArmed = isOn;
    root.toggleAttribute("data-armed", isOn);
    if (!options.isSilent) tick(isOn ? 14 : 6);
  };

  const setBusy = (isOn: boolean): void => {
    if (isOn === isBusy) return;
    isBusy = isOn;
    root.toggleAttribute("data-refreshing", isOn);
    if (isOn) {
      root.setAttribute("data-pulling", "");
      scroller = scrollerOf(root);
      row = content.querySelector(ROW) ?? content.firstElementChild;
      text = row && row.textContent;
      top = row ? placeOf(row) : 0;
      arrivals.observe(content, { childList: true, subtree: true });
      y.to(HELD);
    } else back();
    options.onRefreshingChange?.(isOn);
  };
  const refresh = (): void => {
    if (isBusy || isOver || options.isDisabled) return;
    setBusy(true);
    const settle = (): void => {
      if (!isOver && !options.isRefreshing) setBusy(false);
    };
    let result: unknown;
    try {
      result = options.onRefresh?.();
    } catch (error) {
      settle();
      throw error;
    }
    // A failure stays with the app: `finally` passes it on.
    void Promise.resolve(result).finally(settle);
  };

  let isPulled = false;
  const start = (): void => {
    isPulled = true;
    // Caught on its way back: it goes on from there.
    from = Math.max(0, y.get());
    y.stop();
    root.setAttribute("data-pulling", "");
  };
  const move = (distance: number): void => {
    const way = Math.max(0, from + distance * SHARE);
    const value = way < HELD ? way : HELD + resist(way - HELD, BEYOND);
    y.set(value);
    arm(value >= (isArmed ? ARMED - SLACK : ARMED));
  };
  const end = (isCancelled: boolean): void => {
    const canLoad = isArmed && !isCancelled;
    isPulled = isArmed = false;
    root.removeAttribute("data-armed");
    if (canLoad) refresh();
    else back(0);
  };

  /** Ends the watch over a finger that scrolls: it may pull once the list is at its top. */
  let leave: (() => void) | undefined;
  const watch = (press: PointerEvent): void => {
    leave?.();
    leave = pullOn(press, {
      scroller,
      canPull: (isMine) => !isBusy && !options.isDisabled && (isMine || !isPulled),
      onStart: start,
      onMove: move,
      onBack() {
        isPulled = false;
        arm(false);
        y.set(0);
        rest();
      },
      onEnd: end,
    });
  };

  const drag = attachDrag(root, {
    axis: "y",
    canStart(event) {
      if (isBusy || options.isDisabled || (options.isSelectable && event.pointerType === "mouse")) return false;
      scroller = scrollerOf(root);
      if (event.pointerType !== "mouse") watch(event);
      return !scrolledIn(event.target, scroller);
    },
    canDrag: (_, dy) => dy > 0,
    onStart: start,
    onMove: ({ y: distance }) => move(distance),
    onEnd: ({ isCancelled }) => end(isCancelled),
  });

  const self: PullToRefreshController = {
    get isRefreshing() {
      return isBusy;
    },
    refresh,
    setRefreshing: setBusy,
    press: drag.press,
    cancel() {
      leave?.();
      drag.cancel();
    },
    destroy() {
      isOver = true;
      leave?.();
      drag.destroy();
      y.stop();
      rest();
      root.removeAttribute("data-armed");
      controllers.delete(root);
    },
  };
  controllers.set(root, self);
  return self;
}
