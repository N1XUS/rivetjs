// Reading a line chart with a finger, two fingers, a mouse or keys. Reads its parts by attribute, so any markup works:
//   [data-scrub-chart]
//     [data-scrub-plot]                                        the box the points are placed in
//       [data-scrub-line]                                      the drawing
//       [data-scrub-range] > * > *                             two windows and a place for a copy of the drawing: the part being read.
//                                                              Leave it out when the drawing changes while it is read
//       [data-scrub-mark=from], [data-scrub-mark=to]           hairline and dot; `[data-scrub-dot]` in them moves up and down
//       input[type=range]                                      one step per point: keys and assistive technology
// The box is measured when reading starts; after that only transforms are written.
import { claimTouch, clamp, isSideways, tick, type Gesture } from "../gestures/index.tsx";

export interface ScrubReading {
  /** The point being read. With two fingers the later one. */
  index: number;
  /** The earlier point of two that are compared. */
  from?: number;
}

export interface ScrubChartOptions {
  /** Where the points are in the box: `0, 0` is top left, `1, 1` bottom right. In the order of x. */
  points: readonly { x: number; y: number }[];
  /** No ticks in the hand. */
  isSilent?: boolean;
  /** `null`: nobody reads any more. Called once per point. */
  onScrub?: (reading: ScrubReading | null) => void;
  /** What a screen reader hears. */
  valueText: (reading: ScrubReading) => string;
}

export interface ScrubChartController extends Gesture {
  readonly reading: ScrubReading | null;
  /** A mouse over the plot. */
  hover(event: PointerEvent): void;
  /** `keydown` of the range input: Shift compares, Escape ends. */
  key(event: KeyboardEvent): void;
  /** `input` of the range input. */
  input(event?: Event): void;
  /** The focus left. */
  blur(): void;
  /** The data changed. */
  refresh(): void;
}

/** A finger that rests this long reads, also without moving. Shorter, and a scroll over the chart would flash. */
const REST = 150;
const THRESHOLD = 6;
/** Points this far apart in pixels: the mark glides from one to the next instead of jumping. */
const SPARSE = 12;

interface Finger {
  x: number;
  y: number;
  /** Where it went down. A mouse compares with it. */
  fromX: number;
  fromY: number;
}

const controllers = new WeakMap<HTMLElement, ScrubChartController>();

export function attachScrubChart(root: HTMLElement, options: ScrubChartOptions): ScrubChartController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const part = (name: string): HTMLElement => root.querySelector<HTMLElement>(`[data-scrub-${name}]`)!;
  const plot = part("plot");
  const outer = root.querySelector<HTMLElement>("[data-scrub-range]");
  const inner = outer?.firstElementChild as HTMLElement | undefined;
  const copy = inner?.firstElementChild as HTMLElement | undefined;
  const marks = [part("mark=from"), part("mark=to")] as const;
  const dots = marks.map((mark) => mark.querySelector<HTMLElement>("[data-scrub-dot]")!);
  const input = root.querySelector<HTMLInputElement>("input[type=range]")!;
  const view = root.ownerDocument.defaultView!;

  let reading: ScrubReading | null = null;
  let box: DOMRect | undefined;
  /** Fingers, or the mouse with its button down. */
  const fingers = new Map<number, Finger>();
  let isReading = false;
  let mouse: number | undefined;
  /** Shift was held: compare with this point. */
  let anchor: number | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let seen: PointerEvent | undefined;

  const last = (): number => options.points.length - 1;
  const measure = (): DOMRect => (box ??= plot.getBoundingClientRect());
  const forgetBox = (): void => {
    box = undefined;
  };
  const nearest = (clientX: number): number => {
    const { left, width } = measure();
    const at = (clientX - left) / (width || 1);
    const { points } = options;
    // The first point at or after it, by halves; then the nearer one of the two around.
    let low = 0;
    let high = last();
    while (low < high) {
      const middle = (low + high) >> 1;
      if (points[middle]!.x < at) low = middle + 1;
      else high = middle;
    }
    return low > 0 && at - points[low - 1]!.x < points[low]!.x - at ? low - 1 : low;
  };

  const place = (next: ScrubReading): void => {
    const { width, height } = measure();
    const { points } = options;
    const from = points[next.from ?? 0]!;
    const to = points[next.index]!;
    const start = next.from === undefined ? 0 : from.x * width;
    const end = to.x * width;
    // A window whose right edge is at `end`, in it one whose left edge is at `start`, and the drawing back in its place.
    if (copy) {
      outer!.style.transform = `translate3d(${end - width}px, 0, 0)`;
      inner!.style.transform = `translate3d(${start - end + width}px, 0, 0)`;
      copy.style.transform = `translate3d(${-start}px, 0, 0)`;
    }
    [from, to].forEach((point, i) => {
      marks[i]!.style.transform = `translate3d(${point.x * width}px, 0, 0)`;
      dots[i]!.style.transform = `translate3d(0, ${point.y * height}px, 0)`;
    });
  };
  const describe = (next: ScrubReading): void => {
    input.value = String(next.index);
    input.setAttribute("aria-valuetext", options.valueText(next));
  };
  const show = (next: ScrubReading | null, isTouch = false): void => {
    if (last() < 0) return;
    if (next && next.from === next.index) next = { index: next.index };
    if (next?.index === reading?.index && next?.from === reading?.from && !next === !reading) return;
    const before = reading;
    reading = next;
    if (!next) {
      root.removeAttribute("data-reading");
      root.removeAttribute("data-gliding");
      copy?.replaceChildren();
      describe({ index: last() });
    } else {
      if (!before) copy?.replaceChildren(part("line").cloneNode(true));
      const isSparse = measure().width / Math.max(1, last()) >= SPARSE;
      // Not on the way in, and not when the second mark appears: they are simply there.
      root.toggleAttribute("data-gliding", isSparse && before !== null && (before.from === undefined) === (next.from === undefined));
      place(next);
      root.setAttribute("data-reading", next.from === undefined ? "point" : "range");
      describe(next);
      if (isTouch && !options.isSilent) tick(4);
    }
    options.onScrub?.(next);
  };

  const read = (): void => {
    if (!isReading) return;
    const [first, second] = [...fingers.values()];
    if (!first) return;
    const isMouse = mouse !== undefined;
    const a = nearest(first.x);
    const b = second ? nearest(second.x) : isMouse ? nearest(first.fromX) : a;
    show(a === b ? { index: a } : { index: Math.max(a, b), from: Math.min(a, b) }, !isMouse);
  };
  const begin = (): void => {
    clearTimeout(timer);
    if (isReading) return;
    isReading = true;
    anchor = undefined;
    forgetBox();
    root.ownerDocument.getSelection()?.removeAllRanges();
    read();
  };
  const listen = (isOn: boolean): void => {
    const change = isOn ? "addEventListener" : "removeEventListener";
    view[change]("pointermove", move as EventListener);
    view[change]("pointerup", up as EventListener);
    view[change]("pointercancel", up as EventListener);
  };
  const drop = (id: number): void => {
    if (!fingers.delete(id) || fingers.size) return;
    clearTimeout(timer);
    listen(false);
    isReading = false;
  };
  const down = (event: PointerEvent): void => {
    if (event === seen) return;
    seen = event;
    const isMouse = event.pointerType === "mouse";
    // The handler of the page may sit further out than the plot.
    // A first finger: whatever is still counted was lost.
    if (event.isPrimary) for (const id of [...fingers.keys()]) drop(id);
    if (event.button !== 0 || fingers.size === 2 || !options.points.length || !plot.contains(event.target as Node)) return;
    if (!fingers.size) listen(true);
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY, fromX: event.clientX, fromY: event.clientY });
    mouse = isMouse ? event.pointerId : undefined;
    if (isMouse) {
      // Or the browser would select the text around the chart.
      event.preventDefault();
      // The keys go on from here. A mouse needs no ring for that.
      input.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
    }
    if (isMouse || fingers.size === 2) {
      begin();
      read();
    } else timer = setTimeout(begin, Math.max(0, REST - Math.max(0, performance.now() - event.timeStamp) || 0));
  };
  function move(event: PointerEvent): void {
    const finger = fingers.get(event.pointerId);
    if (!finger) return;
    finger.x = event.clientX;
    finger.y = event.clientY;
    if (!isReading) {
      const dx = finger.x - finger.fromX;
      const dy = finger.y - finger.fromY;
      if (Math.hypot(dx, dy) < THRESHOLD) return;
      // Up or down: the page scrolls.
      if (!isSideways(dx, dy)) return drop(event.pointerId);
      begin();
    }
    read();
  }
  function up(event: PointerEvent): void {
    if (!fingers.has(event.pointerId)) return;
    const wasReading = isReading;
    drop(event.pointerId);
    if (!wasReading) return;
    if (fingers.size) return read();
    if (event.type === "pointerup" && event.pointerType === "mouse") return hover(event);
    show(null);
  }
  /** Only a mouse can be over something without touching it. */
  const hover = (event: PointerEvent): void => {
    if (event.pointerType !== "mouse" || fingers.size) return;
    if (!reading) forgetBox();
    const { left, right, top, bottom } = measure();
    const isInside = event.clientX >= left && event.clientX <= right && event.clientY >= top && event.clientY <= bottom;
    if (event.type === "pointerleave" || !isInside) return show(null);
    anchor = undefined;
    show({ index: nearest(event.clientX) });
  };
  const release = claimTouch(
    plot,
    (dx, dy, event) => fingers.size > 0 && (isReading || event.touches.length > 1 || (Math.hypot(dx, dy) >= THRESHOLD && isSideways(dx, dy))),
  );
  /** The system menu of a long touch. */
  const menu = (event: Event): void => {
    if (fingers.size && mouse === undefined) event.preventDefault();
  };
  plot.addEventListener("pointerdown", down);
  plot.addEventListener("pointermove", hover);
  plot.addEventListener("pointerleave", hover);
  plot.addEventListener("contextmenu", menu);
  view.addEventListener("scroll", forgetBox, { capture: true, passive: true });
  view.addEventListener("resize", forgetBox);

  const cancel = (): void => {
    for (const id of [...fingers.keys()]) drop(id);
    show(null);
  };
  const self: ScrubChartController = {
    get reading() {
      return reading;
    },
    press: down,
    hover,
    cancel,
    key(event) {
      if (event.key === "Escape" && reading) {
        event.preventDefault();
        anchor = undefined;
        show(null);
      } else if (event.key.startsWith("Arrow") || event.key === "Home" || event.key === "End" || event.key.startsWith("Page")) {
        if (event.shiftKey) anchor ??= reading?.index ?? last();
        else anchor = undefined;
      }
    },
    input() {
      const index = clamp(Math.round(input.valueAsNumber) || 0, 0, last());
      forgetBox();
      if (anchor === undefined) return show({ index });
      // The value of the input is the point that moves. It may be the earlier one.
      const other = anchor;
      show({ index: Math.max(index, other), from: Math.min(index, other) });
      input.value = String(index);
    },
    blur() {
      anchor = undefined;
      if (!fingers.size) show(null);
    },
    refresh() {
      forgetBox();
      input.max = String(Math.max(0, last()));
      if (reading) show(null);
      else if (last() >= 0) describe({ index: last() });
    },
    destroy() {
      cancel();
      release();
      plot.removeEventListener("pointerdown", down);
      plot.removeEventListener("pointermove", hover);
      plot.removeEventListener("pointerleave", hover);
      plot.removeEventListener("contextmenu", menu);
      view.removeEventListener("scroll", forgetBox, { capture: true });
      view.removeEventListener("resize", forgetBox);
      controllers.delete(root);
    },
  };
  controllers.set(root, self);
  return self;
}
