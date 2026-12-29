// How far the thumb still is from the pointer that called it: a press far away brings the thumb there in a short glide,
// while it already follows the pointer. Off unless `--rv-color-area-glide` (a time) says how long it takes.
import type { Signal } from "@rivetjs/reactivity";
import { reducesMotion } from "../gestures/utils.ts";
import { getOwnerWindow } from "../interactions/utils.ts";

export interface Lag {
  x: number;
  y: number;
}

const running = new WeakMap<Signal<Lag | null>, () => void>();

/** Lets go of the rest of the way (the pointer is up: a transition of the thumb may take over from where it is seen). */
export function endLag(lag: Signal<Lag | null>): void {
  running.get(lag)?.();
}

/** Starts at `from` (shares of the area, seen minus actual) and closes the gap. */
export function startLag(lag: Signal<Lag | null>, area: Element, from: Lag): void {
  endLag(lag);
  const win = getOwnerWindow(area);
  const text = win.getComputedStyle(area).getPropertyValue("--rv-color-area-glide").trim();
  const time = (parseFloat(text) || 0) * (text.endsWith("ms") ? 1 : 1000);
  if (!(time > 0) || (!from.x && !from.y) || reducesMotion()) return;
  let start: number | undefined;
  let frame = 0;
  const stop = () => {
    win.cancelAnimationFrame(frame);
    running.delete(lag);
    lag.set(null);
  };
  const step = (now: number) => {
    start ??= now;
    const left = 1 - (now - start) / time;
    if (left <= 0) return stop();
    lag.set({ x: from.x * left ** 3, y: from.y * left ** 3 });
    frame = win.requestAnimationFrame(step);
  };
  running.set(lag, stop);
  lag.set(from);
  frame = win.requestAnimationFrame(step);
}
