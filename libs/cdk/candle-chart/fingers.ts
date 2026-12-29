import { put } from "../effects/moving.ts";
import { claimTouch, controlIn, isSideways, reducesMotion, tick } from "../gestures/index.tsx";
import type { CandleParts } from "./parts.ts";
import type { PlotBox, PointInPlot } from "./plot-box.ts";
import type { CandleReader } from "./reader.ts";
import type { CandleChartOptions } from "./types.ts";
import type { ChartView } from "./view.ts";

/** A finger that rests this long, in milliseconds, reads. */
const REST = 260;
/** A throw takes its speed from the last milliseconds of the way. */
const THROW = 80;

/** What the fingers do: nothing, not known yet, move the candles, read one, or zoom. */
type Mode = "" | "wait" | "pan" | "point" | "zoom";

/** Where a finger or a pressed mouse began. */
interface Press extends PointInPlot {
  /** The base candle at the right edge at that moment. */
  at: number;
}

/** Two fingers as they were when the second one came. */
interface Pinch {
  /** Pixels between both fingers, never zero. */
  distance: number;
  /** Pixels that one base candle had. */
  pixels: number;
  /** The place among the candles between both fingers. */
  at: number;
}

/** Everything that fingers on the plot act on. */
interface FingersContext {
  /** The parts: the plot listens, the range input takes the focus. */
  parts: CandleParts;
  /** Turns events into places in the plot. */
  box: PlotBox;
  /** Is moved, thrown and zoomed. */
  view: ChartView;
  /** Reads the candle under a finger that rests. */
  reader: CandleReader;
  /** Tells whether ticks are wanted. */
  options: CandleChartOptions;
}

/** Fingers on the plot, and a mouse with its button pressed. */
export interface PlotFingers {
  /** Takes a `pointerdown`, once also when it comes twice. */
  press(event: PointerEvent): void;
  /** Whether any finger or button is down. */
  isDown(): boolean;
  /** Whether the fingers pan, read, zoom or are about to. */
  isBusy(): boolean;
  /** Lets go of the listeners and the timer. */
  destroy(): void;
}

/** Counts the pixels between two points. */
const distanceOf = (a: PointInPlot, b: PointInPlot): number => Math.hypot(a.x - b.x, a.y - b.y);

/** One finger moves the candles, two zoom, one that rests reads. A mouse moves them with its button pressed. */
export function attachFingers({ parts, box, view, reader, options }: FingersContext): PlotFingers {
  const { input, plot } = parts;
  const page = plot.ownerDocument;
  const { defaultView: window } = page;
  const fingers = new Map<number, PointInPlot>();
  let mode: Mode = "";
  let press: Press = { x: 0, y: 0, at: 0 };
  let pinch: Pinch = { distance: 1, pixels: 1, at: 0 };
  let trail: [at: number, time: number][] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  let seen: PointerEvent | undefined;

  /** Turns the listeners for the way of a finger on or off. */
  const listen = (isOn: boolean): void => {
    const change = isOn ? "addEventListener" : "removeEventListener";
    window![change]("pointermove", move as EventListener);
    window![change]("pointerup", up as EventListener);
    window![change]("pointercancel", up as EventListener);
  };
  /** Remembers where the candles are, for a way that begins at this point. */
  const startWay = (point: PointInPlot, time: number): void => {
    press = { ...point, at: view.right.at };
    trail = [[view.right.at, time]];
  };
  /** Takes text out of the selection: a finger that rests selects words. */
  const clearSelection = (): void => page.getSelection()?.removeAllRanges();
  /** Forgets fingers whose end never arrived. */
  const dropLost = (): void => {
    fingers.clear();
    listen(false);
    mode = "";
  };
  /** Begins to zoom between two fingers. */
  const startPinch = (): void => {
    const [a, b] = [...fingers.values()] as [PointInPlot, PointInPlot];
    mode = "zoom";
    reader.point = null;
    put(view.scale, view.scale.at);
    const pixels = view.pixels();
    const at = view.right.at - (view.plotWidth() - (a.x + b.x) / 2) / pixels;
    pinch = { distance: Math.max(1, distanceOf(a, b)), pixels, at };
  };
  /** Reads once the finger has rested. A press that came late has rested for a while already. */
  const waitForRest = (event: PointerEvent, point: PointInPlot): void => {
    const rested = Math.max(0, performance.now() - event.timeStamp);
    const rest = Math.max(0, REST - (Number.isFinite(rested) ? rested : 0));
    timer = setTimeout(() => {
      if (mode !== "wait") return;
      mode = "point";
      clearSelection();
      if (!options.isSilent) tick(10);
      reader.read(point);
    }, rest);
  };
  /** Takes a finger or a mouse button that goes down. */
  const down = (event: PointerEvent): void => {
    if (event === seen) return;
    seen = event;
    if (controlIn(event.target, plot)) return;
    if (event.isPrimary && fingers.size) dropLost();
    if (event.button || fingers.size === 2) return;
    if (!fingers.size) {
      box.forget();
      listen(true);
    }
    const point = box.pointOf(event);
    fingers.set(event.pointerId, point);
    view.hold();
    clearTimeout(timer);
    if (fingers.size === 2) return startPinch();
    startWay(point, event.timeStamp);
    mode = "wait";
    if (event.pointerType !== "mouse") return waitForRest(event, point);
    event.preventDefault();
    // The keys go on from here. A mouse needs no ring for that.
    input?.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
  };
  /** Zooms by the distance of two fingers. */
  const zoom = (): void => {
    const [a, b] = [...fingers.values()] as [PointInPlot, PointInPlot | undefined];
    if (b) view.zoomAround((pinch.pixels * distanceOf(a, b)) / pinch.distance, pinch.at, (a.x + b.x) / 2);
  };
  /** Finds out whose way this is: to the side it is ours, up and down it is the page's. */
  const decide = (point: PointInPlot, isMouse: boolean): void => {
    const [dx, dy] = [point.x - press.x, point.y - press.y];
    if (Math.hypot(dx, dy) < 5) return;
    clearTimeout(timer);
    mode = isMouse || isSideways(dx, dy) ? "pan" : "";
    if (!mode) return;
    press.x = point.x;
    reader.point = null;
    clearSelection();
  };
  /** Moves the candles with the finger. */
  const pan = (point: PointInPlot, time: number): void => {
    view.pull(press.at - (point.x - press.x) / view.pixels());
    trail.push([view.right.at, time]);
    if (trail.length > 10) trail.shift();
  };
  /** Takes every step of a finger. */
  function move(event: PointerEvent): void {
    if (!fingers.has(event.pointerId)) return;
    const isMouse = event.pointerType === "mouse";
    // The button was let go outside the window.
    if (isMouse && !event.buttons) return up(event);
    const point = box.pointOf(event);
    fingers.set(event.pointerId, point);
    if (mode === "zoom") zoom();
    else if (mode === "point") reader.read(point);
    else if (mode === "wait") decide(point, isMouse);
    if (mode === "pan") pan(point, event.timeStamp);
  }
  /** Works out how fast the candles went at the end, in base candles per second. */
  const speedOf = (event: PointerEvent): number => {
    const last = trail.at(-1)!;
    const first = trail.find(([, time]) => last[1] - time < THROW) ?? last;
    const hasRested = event.timeStamp - last[1] >= 60;
    const isThrown = event.type === "pointerup" && last[1] > first[1] && !hasRested && !reducesMotion();
    return isThrown ? ((last[0] - first[0]) / (last[1] - first[1])) * 1000 : 0;
  };
  /** Takes the end of a finger, also when the system took it away. */
  function up(event: PointerEvent): void {
    if (!fingers.delete(event.pointerId)) return;
    clearTimeout(timer);
    const [left] = [...fingers.values()];
    if (left) {
      // One of two fingers is left: it pans on.
      startWay(left, event.timeStamp);
      mode = "pan";
      return;
    }
    const was = mode;
    listen(false);
    mode = "";
    if (was === "point") reader.read(null);
    if (was === "pan") view.release(speedOf(event));
  }
  /** Keeps the menu of the system away from a finger that rests. */
  const keepMenuAway = (event: Event): void => {
    const isTouchWaiting = mode === "wait" && seen?.pointerType !== "mouse";
    if (mode === "point" || isTouchWaiting) event.preventDefault();
  };

  const releaseTouch = claimTouch(plot, (dx, dy) => {
    if (fingers.size > 1 || mode === "point" || mode === "pan") return true;
    return mode === "wait" && Math.hypot(dx, dy) > 4 && isSideways(dx, dy);
  });
  plot.addEventListener("pointerdown", down);
  plot.addEventListener("contextmenu", keepMenuAway);
  const controller: PlotFingers = {
    press: down,
    isDown: () => fingers.size > 0,
    isBusy: () => mode !== "",
    destroy() {
      clearTimeout(timer);
      listen(false);
      releaseTouch();
      plot.removeEventListener("pointerdown", down);
      plot.removeEventListener("contextmenu", keepMenuAway);
    },
  };
  return controller;
}
