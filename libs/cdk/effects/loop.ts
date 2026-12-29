// The frame loop every effect shares. One `requestAnimationFrame` for the page, one
// IntersectionObserver, one ResizeObserver. An element draws only while it is near the viewport and awake; with nothing awake
// no frame is scheduled. Nothing runs at import time or on the server.

/** What an element draws. `draw` returns `false` once nothing moves any more: it sleeps until `wakeDrawing`. */
export interface Drawing {
  draw(delta: number): boolean;
  resize(width: number, height: number): void;
  /** Shortest time between two frames, in ms. */
  interval: number;
  /** The theme may have changed: read the colours again in the next frame. */
  recheck?(): void;
  dispose?(): void;
}

interface Entry {
  drawing: Drawing;
  near: boolean;
  awake: boolean;
  last: number;
  width: number;
  height: number;
}

const entries = new Map<Element, Entry>();
let frame = 0;
let near: IntersectionObserver | undefined;
let sizes: ResizeObserver | undefined;
let reduced: MediaQueryList | undefined;
let scheme: MediaQueryList | undefined;
let theme: MutationObserver | undefined;
let settle: ReturnType<typeof setTimeout> | undefined;

/** The visitor asked for less motion: effects draw one still frame. */
export function prefersStill(): boolean {
  if (!reduced && typeof matchMedia === "function") {
    reduced = matchMedia("(prefers-reduced-motion: reduce)");
    reduced.addEventListener?.("change", () => {
      for (const element of entries.keys()) wakeDrawing(element);
    });
  }
  return reduced?.matches ?? false;
}

/** A light that is awake looks at its colours by itself; one that sleeps (paused, reduced motion) has to be told. */
function recheckAll(): void {
  for (const [element, { drawing }] of entries) {
    drawing.recheck?.();
    wakeDrawing(element);
  }
}

/** Themes switch by a system setting or by an attribute of `<html>` / `<body>`. Colours may ease over, so look twice. */
function onTheme(): void {
  recheckAll();
  clearTimeout(settle);
  settle = setTimeout(recheckAll, 400);
}

function watchTheme(): void {
  if (!scheme && typeof matchMedia === "function") {
    scheme = matchMedia("(prefers-color-scheme: dark)");
    scheme.addEventListener?.("change", onTheme);
  }
  if (theme || typeof MutationObserver !== "function") return;
  theme = new MutationObserver(onTheme);
  for (const root of [document.documentElement, document.body]) theme.observe(root, { attributes: true, attributeFilter: ["class", "data-theme"] });
}

function schedule(): void {
  if (!frame) frame = requestAnimationFrame(run);
}

function run(now: number): void {
  frame = 0;
  let more = false;
  for (const entry of entries.values()) {
    if (!entry.near || !entry.awake || !entry.width || !entry.height) continue;
    const passed = now - entry.last;
    // 4 ms of slack: a 60 Hz frame that comes slightly early still counts.
    if (passed < entry.drawing.interval - 4) {
      more = true;
      continue;
    }
    entry.last = now;
    let moves = false;
    try {
      moves = entry.drawing.draw(Math.min(0.05, Math.max(0.001, passed / 1000)));
    } catch (error) {
      // A `look` or `voice` of the app threw: this one sleeps, the others go on.
      reportError(error);
    }
    if (moves) more = true;
    else entry.awake = false;
  }
  if (more) schedule();
}

function measure(entry: Entry, width: number, height: number): void {
  if (width === entry.width && height === entry.height) return;
  entry.width = width;
  entry.height = height;
  if (width && height) entry.drawing.resize(width, height);
}

/** Registers `drawing` for `element` (replaces an earlier one) and wakes it. */
export function startDrawing(element: HTMLElement, drawing: Drawing): void {
  stopDrawing(element);
  const entry: Entry = { drawing, near: true, awake: true, last: 0, width: 0, height: 0 };
  entries.set(element, entry);
  watchTheme();
  measure(entry, element.clientWidth, element.clientHeight);
  if (typeof IntersectionObserver === "function") {
    near ??= new IntersectionObserver(
      (records) => {
        for (const record of records) {
          const seen = entries.get(record.target);
          if (!seen) continue;
          seen.near = record.isIntersecting;
          if (seen.near) schedule();
        }
      },
      { rootMargin: "80px" },
    );
    near.observe(element);
  }
  if (typeof ResizeObserver === "function") {
    sizes ??= new ResizeObserver((records) => {
      for (const record of records) {
        const sized = entries.get(record.target);
        if (!sized) continue;
        measure(sized, (record.target as HTMLElement).clientWidth, (record.target as HTMLElement).clientHeight);
        sized.awake = true;
      }
      schedule();
    });
    sizes.observe(element);
  }
  schedule();
}

/** Draws `element` again after its input changed. */
export function wakeDrawing(element: Element): void {
  const entry = entries.get(element);
  if (!entry) return;
  if (!entry.awake) entry.last = 0;
  entry.awake = true;
  schedule();
}

export function drawingOf(element: Element): Drawing | undefined {
  return entries.get(element)?.drawing;
}

export function stopDrawing(element: Element): void {
  const entry = entries.get(element);
  if (!entry) return;
  entries.delete(element);
  near?.unobserve(element);
  sizes?.unobserve(element);
  entry.drawing.dispose?.();
  if (!entries.size) {
    cancelAnimationFrame(frame);
    frame = 0;
    theme?.disconnect();
    theme = undefined;
    clearTimeout(settle);
  }
}

/** Critically damped spring: `[value, velocity]`, moved in place towards `target`. Returns the value. */
export function spring(state: [number, number], target: number, delta: number, stiffness = 46): number {
  state[1] += ((target - state[0]) * stiffness - state[1] * 2 * Math.sqrt(stiffness)) * delta;
  state[0] += state[1] * delta;
  return state[0];
}

/** `true` when a spring rests on its target. */
export function rests(state: readonly [number, number], target: number): boolean {
  return Math.abs(state[0] - target) < 0.004 && Math.abs(state[1]) < 0.02;
}

export const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
export const fraction = (x: number): number => x - Math.floor(x);
export const smooth = (x: number): number => ((x = clamp01(x)), x * x * (3 - 2 * x));
export const TAU: number = Math.PI * 2;
