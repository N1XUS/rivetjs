import { attachDrag, attachHold, clamp } from "../gestures/index.tsx";
import { itemOf, itemsOf, keyOf, scrollerOf } from "./items.ts";
import type { Point, SelectGridOptions } from "./types.ts";

/** A fast finger is checked every this many pixels of its way. */
const BRUSH = 8;
/** Scrolling starts this near the edge, and gets this fast (pixels per millisecond). */
const EDGE = 56;
const FASTEST = 0.9;

/** An item and the place it had when the sweep began. */
interface Box {
  /** The key of the item, by which the selection knows it. */
  key: string;
  /** Its left edge in the window, in pixels. */
  left: number;
  /** Its upper edge in the window, in pixels. */
  top: number;
  /** Its right edge in the window, in pixels. */
  right: number;
  /** Its lower edge in the window, in pixels. */
  bottom: number;
}

/** One sweep, from the item under the finger until the finger is up. The point is where the finger is now. */
interface Sweep extends Point {
  /** The selection before the sweep, for giving it back. */
  before: ReadonlySet<string>;
  /** The selection as the sweep has made it so far. */
  now: Set<string>;
  /** Whether items join the selection. The first item decides it. */
  isAdding: boolean;
  /** Places of the items when the sweep began. */
  boxes: Box[];
  /** How far the grid has scrolled since then. */
  scrolled: number;
  /** The element that scrolls the grid. */
  scroller: HTMLElement;
  /** The upper edge of what is seen of the grid. */
  top: number;
  /** The lower edge of what is seen of the grid. */
  bottom: number;
  /** The next picture while the grid scrolls on by itself, else 0. */
  frame: number;
  /** The time of the last picture, 0 before the first one. */
  last: number;
}

/** What the sweep needs from the grid around it. */
interface SweepHost {
  /** Whether two fingers are down, which means the size and not the selection. */
  isPinching: () => boolean;
  /** Answers with a short vibration, unless the app turned it off. */
  feel: (ms: number) => void;
}

/** Selecting with a finger or a mouse, for the grid around it. */
export interface SweepController {
  /** Hands in a press that began before the code was there. */
  press(event: PointerEvent): void;
  /** Ends the sweep. What it selected stays. */
  cancel(): void;
  /** Ends the sweep because a second finger came, and gives back the selection from before. */
  undo(): void;
  /** Ends the sweep and lets go of all listeners. */
  destroy(): void;
}

/** Whether the point lies in this item. Its right and lower edge belong to the next one. */
const isInside = (box: Box, x: number, y: number): boolean =>
  x >= box.left && x < box.right && y >= box.top && y < box.bottom;

/** The items with their places, measured once: after that a sweep only counts. */
const boxesOf = (grid: HTMLElement): Box[] =>
  itemsOf(grid).map((item) => {
    const { left, top, right, bottom } = item.getBoundingClientRect();
    return { key: keyOf(item), left, top, right, bottom };
  });

/** Starts a sweep at this point, `undefined` when no item is there. */
function sweepFrom(grid: HTMLElement, from: Point, before: ReadonlySet<string>): Sweep | undefined {
  const boxes = boxesOf(grid);
  const first = boxes.find((box) => isInside(box, from.x, from.y));
  if (!first) return undefined;
  const height = grid.ownerDocument.defaultView!.innerHeight;
  const scroller = scrollerOf(grid);
  const isPage = scroller === grid.ownerDocument.scrollingElement;
  const edges = isPage ? { top: 0, bottom: height } : scroller.getBoundingClientRect();
  return {
    before,
    now: new Set(before),
    isAdding: !before.has(first.key),
    boxes,
    ...from,
    scrolled: 0,
    scroller,
    top: Math.max(0, edges.top),
    bottom: Math.min(height, edges.bottom),
    frame: 0,
    last: 0,
  };
}

/** Moves the finger on and takes every item on its way. Returns whether the selection changed. */
function brush(run: Sweep, x: number, y: number, scrolled: number): boolean {
  const x0 = run.x;
  const y0 = run.y + run.scrolled;
  const y1 = y + scrolled;
  const steps = Math.ceil(Math.hypot(x - x0, y1 - y0) / BRUSH) || 1;
  let hasChanged = false;
  for (let i = 0; i <= steps; i++) {
    const px = x0 + ((x - x0) * i) / steps;
    const py = y0 + ((y1 - y0) * i) / steps;
    const hit = run.boxes.find((box) => isInside(box, px, py));
    if (!hit || run.now.has(hit.key) === run.isAdding) continue;
    if (run.isAdding) run.now.add(hit.key);
    else run.now.delete(hit.key);
    hasChanged = true;
  }
  Object.assign(run, { x, y, scrolled });
  return hasChanged;
}

/** How far the finger is inside the strip at an edge: negative at the upper one, 0 between the two. */
function nearEdge(run: Sweep): number {
  if (run.y < run.top + EDGE) return run.y - run.top - EDGE;
  return run.y > run.bottom - EDGE ? run.y - run.bottom + EDGE : 0;
}

/**
 * Selecting by sweeping: hold an item, or swipe sideways, and every item the finger touches takes the state
 * that the first one got. Near the upper or lower edge the grid scrolls on under the finger.
 */
export function attachSweep(
  grid: HTMLElement,
  options: SelectGridOptions,
  { isPinching, feel }: SweepHost,
): SweepController {
  let run: Sweep | undefined;
  let from: Point = { x: 0, y: 0 };

  /** Takes the items up to this point and tells the app when some joined or left. */
  const sweepTo = (sweep: Sweep, x: number, y: number, scrolled: number): void => {
    if (!brush(sweep, x, y, scrolled)) return;
    feel(5);
    options.onSelectionChange(new Set(sweep.now));
  };

  /** Scrolls on by one picture. Runs only while the finger is near an edge. */
  const scroll = (time: number): void => {
    const sweep = run;
    if (!sweep) return;
    const near = nearEdge(sweep);
    if (!near) return void (sweep.frame = 0);
    const ms = sweep.last ? Math.min(50, time - sweep.last) : 0;
    sweep.last = time;
    const before = sweep.scroller.scrollTop;
    sweep.scroller.scrollTop = before + clamp(near / EDGE, -1, 1) * FASTEST * ms;
    const moved = sweep.scroller.scrollTop - before;
    if (moved) sweepTo(sweep, sweep.x, sweep.y, sweep.scrolled + moved);
    sweep.frame = requestAnimationFrame(scroll);
  };

  /** Starts the sweep with the item that was pressed. */
  const begin = (): void => {
    if (run) return;
    run = sweepFrom(grid, from, options.selectedKeys);
    if (!run) return;
    grid.setAttribute("data-selecting", "");
    feel(16);
    sweepTo(run, from.x, from.y, 0);
  };

  /** Follows the finger, and starts to scroll when it comes near an edge. */
  const go = (event: PointerEvent): void => {
    if (!run) return;
    sweepTo(run, event.clientX, event.clientY, run.scrolled);
    // The app may have taken the grid away because of what it was just told.
    if (!run || run.frame) return;
    run.last = 0;
    run.frame = requestAnimationFrame(scroll);
  };

  /** Ends the sweep. The selection stays as it is. */
  const end = (): void => {
    if (!run) return;
    cancelAnimationFrame(run.frame);
    run = undefined;
    grid.removeAttribute("data-selecting");
  };

  /** Whether a press may become a sweep. Remembers where it began. */
  const canStart = (event: PointerEvent): boolean => {
    if (options.isDisabled || isPinching() || !itemOf(event.target)) return false;
    from = { x: event.clientX, y: event.clientY };
    return true;
  };

  /** Follows a drag, which tells first how far it has come. */
  const onMove = (_: unknown, event: PointerEvent): void => go(event);
  const drag = { onStart: begin, onMove, onEnd: end };
  const hold = attachHold(grid, { delay: 300, canStart, onHold: begin, onMove: go, onEnd: end });
  const touch = attachDrag(grid, {
    axis: "x",
    canStart: (event) => event.pointerType !== "mouse" && canStart(event),
    ...drag,
  });
  // A mouse does not scroll by dragging, so it may start in any direction.
  const mouse = attachDrag(grid, {
    canStart: (event) => event.pointerType === "mouse" && canStart(event),
    ...drag,
  });

  const self: SweepController = {
    press(event) {
      hold.press(event);
      touch.press(event);
      mouse.press(event);
    },
    cancel() {
      hold.cancel();
      touch.cancel();
      mouse.cancel();
      end();
    },
    undo() {
      if (run) options.onSelectionChange(new Set(run.before));
      end();
      hold.cancel();
      touch.cancel();
    },
    destroy() {
      end();
      hold.destroy();
      touch.destroy();
      mouse.destroy();
    },
  };
  return self;
}
