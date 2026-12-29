import { attachDrag, clamp, ownPart, resist, springValue, tick } from "../gestures/index.tsx";
import { pullOn, scrolledIn } from "../gestures/pull-on.ts";
import { createArrivals } from "./arrivals.ts";
import type { PullToRefreshController, PullToRefreshOptions } from "./types.ts";

/** Letting go from here on loads, in pixels of the list. The ring is full exactly here. */
const ARMED = 56;
/** A resting finger trembles: going back takes this much. */
const SLACK = 10;
/** Where the list waits while it loads. */
const HELD = 60;
/** The list follows at this share of the finger, and slower and slower after `HELD`. */
const SHARE = 0.6;
/** How far the list can be pulled beyond `HELD` at most. */
const BEYOND = 70;

const controllers = new WeakMap<HTMLElement, PullToRefreshController>();

/** Lets people pull a list down to load it again. The page keeps its scroll, and its own pull. */
export function attachPullToRefresh(
  root: HTMLElement,
  options: PullToRefreshOptions = {},
): PullToRefreshController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const content = ownPart(root, "[data-pull-to-refresh]", "[data-pull-content]");
  const indicator = ownPart(root, "[data-pull-to-refresh]", "[data-pull-indicator]");
  if (!content || !indicator) {
    throw new Error("attachPullToRefresh: the root needs [data-pull-content] and [data-pull-indicator]");
  }

  let scroller: Element = root;
  let isBusy = root.hasAttribute("data-refreshing");
  let isArmed = false;
  /** The element is gone: a late answer of the app changes nothing. */
  let isOver = false;
  /** The finger that pulls, and where the list was when it began. */
  const pull = { isOn: false, from: 0 };

  /** How far the list is down, in pixels. */
  const y = springValue(isBusy ? HELD : 0, {
    pose: (value) => [
      [content, { transform: `translate3d(0, ${value}px, 0)` }],
      [
        indicator,
        {
          opacity: isBusy ? 1 : clamp(value / 40, 0, 1),
          transform: `translate3d(0, ${Math.min(0, value - HELD) * 0.5}px, 0)`,
        },
      ],
    ],
    follow: (value) => {
      const progress = Math.max(0, value / ARMED);
      indicator.style.setProperty("--pull-progress", progress.toFixed(3));
      options.onProgress?.(progress);
    },
  });
  /** New rows take the place the indicator had: the old ones stay where the eye is, and slide on from there. */
  const arrivals = createArrivals(content, (height) => {
    // Further down the browser keeps the rows in place by itself.
    if (scroller.scrollTop > 1) return;
    y.set(y.get() - height);
    if (isBusy) y.to(HELD, { velocity: 0 });
    else goBack(0);
  });

  /** Leaves nothing behind. A transform at rest would keep `position: fixed` inside the list from working. */
  const rest = (): void => {
    root.removeAttribute("data-pulling");
    arrivals.stop();
    content.style.transform = indicator.style.transform = indicator.style.opacity = "";
  };
  /** Lets the list go up to its place. */
  const goBack = (velocity?: number): void => y.to(0, { velocity, onRest: rest });
  /** Says, once per change, whether letting go loads. */
  const arm = (isOn: boolean): void => {
    if (isOn === isArmed) return;
    isArmed = isOn;
    root.toggleAttribute("data-armed", isOn);
    options.onArmedChange?.(isOn);
    if (!options.isSilent) tick(isOn ? 14 : 6);
  };

  /** Holds the list open while something loads, or lets it go. */
  const setBusy = (isOn: boolean): void => {
    if (isOn === isBusy) return;
    isBusy = isOn;
    root.toggleAttribute("data-refreshing", isOn);
    if (isOn) {
      root.setAttribute("data-pulling", "");
      scroller = scrollerOf(root);
      arrivals.watch();
      y.to(HELD);
    } else goBack();
    options.onRefreshingChange?.(isOn);
  };
  /** Asks the app to load, and waits for its answer. */
  const refresh = (): void => {
    if (isBusy || isOver || options.isDisabled) return;
    setBusy(true);
    /** The answer is there, good or bad. An app that keeps the state ends the wait itself. */
    const settle = (): void => {
      if (!isOver && !options.isRefreshing) setBusy(false);
    };
    let answer: unknown;
    try {
      answer = options.onRefresh?.();
    } catch (error) {
      settle();
      throw error;
    }
    // A failure stays with the app: `finally` passes it on.
    void Promise.resolve(answer).finally(settle);
  };

  /** A pull begins. Caught on its way back, the list goes on from where it is. */
  const start = (): void => {
    pull.isOn = true;
    pull.from = Math.max(0, y.get());
    y.stop();
    root.setAttribute("data-pulling", "");
  };
  /** The finger is `distance` pixels below the place where the pull began. */
  const move = (distance: number): void => {
    const way = Math.max(0, pull.from + distance * SHARE);
    const value = way < HELD ? way : HELD + resist(way - HELD, BEYOND);
    y.set(value);
    arm(value >= (isArmed ? ARMED - SLACK : ARMED));
  };
  /** The finger is back where the pull began, and scrolls again. */
  const giveUp = (): void => {
    pull.isOn = false;
    arm(false);
    y.set(0);
    rest();
  };
  /** The finger let go, or was taken away by the system. */
  const end = (isCancelled: boolean): void => {
    const wasArmed = isArmed;
    pull.isOn = isArmed = false;
    root.removeAttribute("data-armed");
    if (wasArmed && !isCancelled && !options.isDisabled) refresh();
    else goBack(0);
    if (wasArmed) options.onArmedChange?.(false);
  };

  /** Ends the watch over a finger that scrolls: it may pull once the list is at its top. */
  let stopWatching: (() => void) | undefined;
  /** Follows a finger the browser has taken for scrolling. */
  const watch = (press: PointerEvent): void => {
    stopWatching?.();
    stopWatching = pullOn(press, {
      scroller,
      canPull: (isPulling) => !isBusy && !options.isDisabled && (isPulling || !pull.isOn),
      onStart: start,
      onMove: move,
      onBack: giveUp,
      onEnd: end,
    });
  };
  const drag = attachDrag(root, {
    axis: "y",
    canStart(event) {
      const isMouse = event.pointerType === "mouse";
      if (isBusy || options.isDisabled || (options.isSelectable && isMouse)) return false;
      scroller = scrollerOf(root);
      if (!isMouse) watch(event);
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
      stopWatching?.();
      drag.cancel();
    },
    destroy() {
      isOver = true;
      stopWatching?.();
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

/** What scrolls the list: the first scroll container from the root outwards, else the page. */
const scrollerOf = (root: HTMLElement): Element => {
  const page = root.ownerDocument.scrollingElement ?? root.ownerDocument.documentElement;
  let element: HTMLElement | null = root;
  while (element && element !== page && element.tagName !== "BODY") {
    if (/auto|scroll/.test(getComputedStyle(element).overflowY)) return element;
    element = element.parentElement;
  }
  return page;
};
