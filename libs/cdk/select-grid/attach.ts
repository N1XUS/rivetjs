// A grid of pictures to select from. Reads its parts by attribute:
//   [data-select-grid] with `--select-grid-columns` in its style > … > button[data-select-item][data-key]
// - Hold an item, or swipe sideways: from there on every item the finger touches takes the state the first one got.
// - Near the upper or lower edge the grid scrolls on under the finger.
// - Pinch: fewer or more columns. Any change of `--select-grid-columns`, from here or from the app, moves the items to their new
//   places by transform and keeps the item in the middle of the pinch where it is.
import { attachDrag, attachHold, clamp, claimTouch, directionOf, reducesMotion, tick, type Gesture } from "../gestures/index.tsx";

export interface SelectGridOptions {
  isDisabled?: boolean;
  /** No tick in the hand. */
  isSilent?: boolean;
  /** `data-key`s that are selected. Read when needed. */
  selectedKeys: ReadonlySet<string>;
  /** Called with every item that joins or leaves, also while the finger is down. */
  onSelectionChange: (keys: Set<string>) => void;
  columns: number;
  /** Largest items. @default 3 */
  minColumns?: number;
  /** Smallest items. @default 6 */
  maxColumns?: number;
  /** Write the number to `--select-grid-columns`. */
  onColumnsChange: (columns: number) => void;
}

export interface SelectGridController extends Gesture {
  /** Selects an item, or takes it out. */
  toggle(item: HTMLElement): void;
  /** Arrow keys, Home, End, with Shift to select; + and - for the size; Control or Command + A; Escape. */
  key(event: KeyboardEvent): void;
  /** Makes the grid one stop for the Tab key. */
  focus(event: FocusEvent): void;
}

interface Box {
  key: string;
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const COLUMNS = "--select-grid-columns";
const FLUID = "cubic-bezier(0.32, 0.72, 0, 1)";
/** A fast finger is checked every this many pixels of its way. */
const BRUSH = 8;
/** Scrolling starts this near the edge, and gets this fast (pixels per millisecond). */
const EDGE = 56;
const FASTEST = 0.9;
/** How much the distance of two fingers changes for one column. */
const SPREAD = 1.25;

const controllers = new WeakMap<HTMLElement, SelectGridController>();

/** What scrolls the grid. */
function scrollerOf(grid: HTMLElement): HTMLElement {
  for (let element: HTMLElement | null = grid; element; element = element.parentElement)
    if (/auto|scroll/.test(getComputedStyle(element).overflowY) && element.scrollHeight > element.clientHeight) return element;
  return (grid.ownerDocument.scrollingElement as HTMLElement | null) ?? grid.ownerDocument.documentElement;
}

export function attachSelectGrid(grid: HTMLElement, options: SelectGridOptions): SelectGridController {
  const existing = controllers.get(grid);
  if (existing) return existing;
  const view = grid.ownerDocument.defaultView!;

  const itemsOf = (): HTMLElement[] => [...grid.querySelectorAll<HTMLElement>("[data-select-item]:not(:disabled)")];
  const itemOf = (target: EventTarget | null): HTMLElement | undefined =>
    (target instanceof Element && target.closest<HTMLElement>("[data-select-item]:not(:disabled)")) || undefined;
  const feel = (ms: number): void => {
    if (!options.isSilent) tick(ms);
  };

  /* Selecting with a finger ------------------------------------------------------------------- */

  interface Paint {
    before: ReadonlySet<string>;
    now: Set<string>;
    isAdding: boolean;
    /** Places of the items when the painting began. */
    boxes: Box[];
    x: number;
    y: number;
    /** How far the grid has scrolled since. */
    scrolled: number;
    scroller: HTMLElement;
    top: number;
    bottom: number;
    frame: number;
    last: number;
  }
  let paint: Paint | undefined;
  let from = { x: 0, y: 0 };

  const brush = (run: Paint, x: number, y: number, scrolled: number): void => {
    const x0 = run.x;
    const y0 = run.y + run.scrolled;
    const y1 = y + scrolled;
    const steps = Math.ceil(Math.hypot(x - x0, y1 - y0) / BRUSH) || 1;
    let joined = 0;
    for (let i = 0; i <= steps; i++) {
      const px = x0 + ((x - x0) * i) / steps;
      const py = y0 + ((y1 - y0) * i) / steps;
      const hit = run.boxes.find((box) => px >= box.left && px < box.right && py >= box.top && py < box.bottom);
      if (!hit || run.now.has(hit.key) === run.isAdding) continue;
      if (run.isAdding) run.now.add(hit.key);
      else run.now.delete(hit.key);
      joined++;
    }
    run.x = x;
    run.y = y;
    run.scrolled = scrolled;
    if (!joined) return;
    feel(5);
    options.onSelectionChange(new Set(run.now));
  };
  /** Runs only while the finger is near an edge. */
  const scroll = (time: number): void => {
    const run = paint;
    if (!run) return;
    const near = run.y < run.top + EDGE ? run.y - run.top - EDGE : run.y > run.bottom - EDGE ? run.y - run.bottom + EDGE : 0;
    if (!near) return void (run.frame = 0);
    const ms = run.last ? Math.min(50, time - run.last) : 0;
    run.last = time;
    const before = run.scroller.scrollTop;
    run.scroller.scrollTop = before + clamp(near / EDGE, -1, 1) * FASTEST * ms;
    const moved = run.scroller.scrollTop - before;
    if (moved) brush(run, run.x, run.y, run.scrolled + moved);
    run.frame = requestAnimationFrame(scroll);
  };
  const begin = (): void => {
    if (paint) return;
    const boxes = itemsOf().map((item): Box => {
      const { left, top, right, bottom } = item.getBoundingClientRect();
      return { key: item.dataset.key ?? "", left, top, right, bottom };
    });
    const first = boxes.find((box) => from.x >= box.left && from.x < box.right && from.y >= box.top && from.y < box.bottom);
    if (!first) return;
    const scroller = scrollerOf(grid);
    const isPage = scroller === grid.ownerDocument.scrollingElement;
    const edges = isPage ? { top: 0, bottom: view.innerHeight } : scroller.getBoundingClientRect();
    const before = options.selectedKeys;
    paint = {
      before,
      now: new Set(before),
      isAdding: !before.has(first.key),
      boxes,
      ...from,
      scrolled: 0,
      scroller,
      top: Math.max(0, edges.top),
      bottom: Math.min(view.innerHeight, edges.bottom),
      frame: 0,
      last: 0,
    };
    grid.setAttribute("data-selecting", "");
    feel(16);
    brush(paint, from.x, from.y, 0);
  };
  const go = (event: PointerEvent): void => {
    const run = paint;
    if (!run) return;
    brush(run, event.clientX, event.clientY, run.scrolled);
    if (run.frame) return;
    run.last = 0;
    run.frame = requestAnimationFrame(scroll);
  };
  const end = (): void => {
    if (!paint) return;
    cancelAnimationFrame(paint.frame);
    paint = undefined;
    grid.removeAttribute("data-selecting");
  };

  const canStart = (event: PointerEvent): boolean => {
    if (options.isDisabled || fingers.size > 1 || !itemOf(event.target)) return false;
    from = { x: event.clientX, y: event.clientY };
    return true;
  };
  const hold = attachHold(grid, { delay: 300, canStart, onHold: begin, onMove: go, onEnd: end });
  const onStart = begin;
  const onMove = (_: unknown, event: PointerEvent): void => go(event);
  const sweep = attachDrag(grid, { axis: "x", canStart: (event) => event.pointerType !== "mouse" && canStart(event), onStart, onMove, onEnd: end });
  // A mouse does not scroll by dragging, so it may start in any direction.
  const mouse = attachDrag(grid, { canStart: (event) => event.pointerType === "mouse" && canStart(event), onStart, onMove, onEnd: end });

  /* Columns ----------------------------------------------------------------------------------- */

  const fingers = new Map<number, { x: number; y: number }>();
  let apart = 0;
  /** The point that stays in place when the columns change. */
  let centre: { x: number; y: number } | undefined;
  let shown = grid.style.getPropertyValue(COLUMNS);
  let flights: Animation[] = [];

  const setColumns = (next: number, point?: { x: number; y: number }): void => {
    const columns = clamp(next, options.minColumns ?? 3, options.maxColumns ?? 6);
    if (columns === options.columns || options.isDisabled) return;
    centre = point;
    feel(10);
    options.onColumnsChange(columns);
  };
  const rearrange = (): void => {
    const next = grid.style.getPropertyValue(COLUMNS);
    if (next === shown) return;
    const point = centre;
    centre = undefined;
    const items = itemsOf();
    // Not painted yet: the old number goes back for a moment to see where everything was. Before anything is measured: a layout with
    // fewer rows would cut the scroll position.
    grid.style.setProperty(COLUMNS, shown);
    const scroller = scrollerOf(grid);
    const top = scroller.scrollTop;
    const before = items.map((item) => item.getBoundingClientRect());
    for (const flight of flights.splice(0)) flight.cancel();
    const height = view.innerHeight;
    const isSeen = (box: DOMRect): boolean => box.bottom > -60 && box.top < height + 60;
    const focused = items.indexOf(grid.ownerDocument.activeElement as HTMLElement);
    let anchor = point
      ? before.findIndex((box) => point.x >= box.left && point.x <= box.right && point.y >= box.top && point.y <= box.bottom)
      : focused >= 0 && isSeen(before[focused]!)
        ? focused
        : -1;
    if (anchor < 0)
      anchor = Math.max(
        0,
        before.findIndex((box) => box.top >= 0),
      );
    shown = next;
    grid.style.setProperty(COLUMNS, next);
    observer.takeRecords();
    const middle = (box: DOMRect): number => box.top + box.height / 2;
    const start = scroller.scrollTop;
    // A grid that shows its beginning goes on showing it.
    if (items[anchor] && (point || top)) scroller.scrollTop = start + middle(items[anchor]!.getBoundingClientRect()) - middle(before[anchor]!);
    if (reducesMotion()) return;
    const after = items.map((item) => item.getBoundingClientRect());
    items.forEach((item, i) => {
      const [was, is] = [before[i]!, after[i]!];
      if (!is.width || (!isSeen(was) && !isSeen(is))) return;
      flights.push(
        item.animate(
          [
            { transformOrigin: "0 0", transform: `translate(${was.left - is.left}px, ${was.top - is.top}px) scale(${was.width / is.width})` },
            { transformOrigin: "0 0", transform: "none" },
          ],
          { duration: 320, easing: FLUID },
        ),
      );
    });
  };
  const observer = new MutationObserver(rearrange);
  observer.observe(grid, { attributes: true, attributeFilter: ["style"] });

  const pinch = (): { apart: number; x: number; y: number } => {
    const [a, b] = [...fingers.values()];
    return { apart: Math.hypot(a!.x - b!.x, a!.y - b!.y), x: (a!.x + b!.x) / 2, y: (a!.y + b!.y) / 2 };
  };
  const listen = (isOn: boolean): void => {
    const change = isOn ? "addEventListener" : "removeEventListener";
    view[change]("pointermove", moveFinger as EventListener);
    view[change]("pointerup", liftFinger as EventListener);
    view[change]("pointercancel", liftFinger as EventListener);
  };
  const putFinger = (event: PointerEvent): void => {
    if (event.pointerType === "mouse" || options.isDisabled) return;
    // The primary finger is the first one: the end of an earlier touch never came.
    if (event.isPrimary) fingers.clear();
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    listen(true);
    if (fingers.size !== 2) return;
    apart = pinch().apart;
    // The first finger did not mean to select.
    if (paint) options.onSelectionChange(new Set(paint.before));
    end();
    hold.cancel();
    sweep.cancel();
  };
  function moveFinger(event: PointerEvent): void {
    const finger = fingers.get(event.pointerId);
    if (!finger) return;
    finger.x = event.clientX;
    finger.y = event.clientY;
    if (fingers.size !== 2) return;
    const now = pinch();
    const spread = now.apart / Math.max(1, apart);
    if (spread < SPREAD && spread > 1 / SPREAD) return;
    apart = now.apart;
    setColumns(options.columns + (spread > 1 ? -1 : 1), now);
  }
  function liftFinger(event: PointerEvent): void {
    fingers.delete(event.pointerId);
    if (!fingers.size) listen(false);
  }
  grid.addEventListener("pointerdown", putFinger);
  const release = claimTouch(grid, (_dx, _dy, event) => event.touches.length > 1);

  /** A pinch on a trackpad arrives as a wheel with the Control key. */
  let rolled = 0;
  const wheel = (event: WheelEvent): void => {
    if (!event.ctrlKey || options.isDisabled) return;
    event.preventDefault();
    rolled = Math.sign(rolled) === Math.sign(event.deltaY) ? rolled + event.deltaY : event.deltaY;
    if (Math.abs(rolled) < 24) return;
    setColumns(options.columns + Math.sign(rolled), { x: event.clientX, y: event.clientY });
    rolled = 0;
  };
  grid.addEventListener("wheel", wheel, { passive: false });

  /* Keyboard ---------------------------------------------------------------------------------- */

  /** The one item the Tab key goes to, from the first focus on. */
  let stop: HTMLElement | undefined;
  const setStop = (item: HTMLElement | undefined): void => {
    stop = item;
    for (const each of itemsOf()) if (each.tabIndex !== (each === item ? 0 : -1)) each.tabIndex = each === item ? 0 : -1;
  };
  /** Items came or went. */
  const members = new MutationObserver(() => {
    if (stop) setStop(stop.isConnected ? stop : itemsOf()[0]);
  });
  members.observe(grid, { childList: true, subtree: true });

  /** Shift + arrows select from here on. */
  let range: { from: number; before: ReadonlySet<string> } | undefined;

  const self: SelectGridController = {
    press(event) {
      putFinger(event);
      hold.press(event);
      sweep.press(event);
      mouse.press(event);
    },
    cancel() {
      hold.cancel();
      sweep.cancel();
      mouse.cancel();
      end();
    },
    toggle(item) {
      if (options.isDisabled) return;
      const keys = new Set(options.selectedKeys);
      const key = item.dataset.key ?? "";
      if (!keys.delete(key)) keys.add(key);
      range = undefined;
      options.onSelectionChange(keys);
    },
    focus(event) {
      const item = itemOf(event.target);
      if (item && item !== stop) setStop(item);
    },
    key(event) {
      const item = itemOf(event.target);
      if (!item || options.isDisabled || event.altKey) return;
      const items = itemsOf();
      const at = items.indexOf(item);
      const done = (): void => event.preventDefault();
      if (event.ctrlKey || event.metaKey) {
        if (event.key.toLowerCase() !== "a") return;
        options.onSelectionChange(new Set(items.map((each) => each.dataset.key ?? "")));
        return done();
      }
      if (event.key === "Escape") {
        if (!options.selectedKeys.size) return;
        event.stopPropagation();
        options.onSelectionChange(new Set());
        return done();
      }
      if (event.key === "+" || event.key === "=") return (setColumns(options.columns - 1), done());
      if (event.key === "-") return (setColumns(options.columns + 1), done());
      const side = directionOf(grid);
      const { columns } = options;
      const steps: Record<string, number> = {
        ArrowLeft: at - side,
        ArrowRight: at + side,
        ArrowUp: at - columns,
        ArrowDown: at + columns,
        Home: 0,
        End: items.length - 1,
      };
      if (event.key !== "Shift" && !event.shiftKey) range = undefined;
      const next = steps[event.key];
      if (next === undefined) return;
      done();
      // Down from the row above a short last row goes to the last item.
      const isPast = next >= items.length && Math.floor(at / columns) < Math.floor((items.length - 1) / columns);
      const target = items[isPast ? items.length - 1 : next];
      if (!target) return;
      if (event.shiftKey) {
        range ??= { from: at, before: options.selectedKeys };
        const to = items.indexOf(target);
        const keys = new Set(range.before);
        for (const each of items.slice(Math.min(range.from, to), Math.max(range.from, to) + 1)) keys.add(each.dataset.key ?? "");
        options.onSelectionChange(keys);
      }
      target.focus();
    },
    destroy() {
      end();
      hold.destroy();
      sweep.destroy();
      mouse.destroy();
      release();
      listen(false);
      observer.disconnect();
      members.disconnect();
      for (const flight of flights.splice(0)) flight.cancel();
      grid.removeEventListener("pointerdown", putFinger);
      grid.removeEventListener("wheel", wheel);
      controllers.delete(grid);
    },
  };
  controllers.set(grid, self);
  return self;
}
