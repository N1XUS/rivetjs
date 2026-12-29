// `@rivetjs/cdk/effects` veil, spotlight and pointer heat: when they draw and when they sleep, which side stays clear, the
// pointer's trail, reduced motion, cleanup. A fake frame clock and a fake 2D context, as in effects.test.ts.
import { Window } from "happy-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import type { EffectFrame } from "../effects/cells.ts";

const win = new Window();
let frames = new Map<number, (now: number) => void>();
let id = 0;
let now = 1000;
let still = false;
let drawn = 0;
let lastImage: { data: Uint8ClampedArray; width: number; height: number } | undefined;

beforeEach(() => {
  vi.stubGlobal("window", win);
  vi.stubGlobal("document", win.document);
  vi.stubGlobal("getComputedStyle", win.getComputedStyle.bind(win));
  vi.stubGlobal("matchMedia", () => ({
    get matches() {
      return still;
    },
    addEventListener() {},
  }));
  vi.stubGlobal("requestAnimationFrame", (cb: (now: number) => void) => (frames.set(++id, cb), id));
  vi.stubGlobal("cancelAnimationFrame", (n: number) => void frames.delete(n));
  Object.defineProperty(win.HTMLCanvasElement.prototype, "getContext", {
    configurable: true,
    value(this: { width: number; height: number; _context?: unknown }) {
      return (this._context ??= new Proxy(
        {
          canvas: this,
          createImageData: (width: number, height: number) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) }),
          getImageData: () => ({ data: [20, 20, 20, 255] }),
          putImageData: (image: typeof lastImage) => {
            drawn++;
            lastImage = image;
          },
        } as Record<string, unknown>,
        { get: (target, key: string) => target[key] ?? (() => undefined), set: () => true },
      ));
    },
  });
  still = false;
  drawn = 0;
  lastImage = undefined;
});

const { auroraField, drawEffect, drawSpotlight, drawVeil, lineField, stopEffect } = await import("../effects/index.ts");
const { resolveColors, resolvePalette } = await import("../effects/palette.ts");

const layers: HTMLElement[] = [];
function layer(width: number, height: number, dir?: "rtl"): { layer: HTMLElement; host: HTMLElement } {
  const host = win.document.createElement("div") as unknown as HTMLElement;
  const element = win.document.createElement("div") as unknown as HTMLElement;
  if (dir) element.style.direction = dir;
  Object.defineProperty(element, "clientWidth", { value: width });
  Object.defineProperty(element, "clientHeight", { value: height });
  for (const [key, value] of [["clientWidth", width] as const, ["clientHeight", height] as const]) Object.defineProperty(host, key, { value });
  host.getBoundingClientRect = () => ({ left: 0, top: 0, width, height }) as DOMRect;
  host.append(element);
  win.document.body.append(host as never);
  layers.push(element);
  return { layer: element, host };
}
function run(count: number): void {
  for (let i = 0; i < count; i++) {
    now += 40;
    const due = [...frames.values()];
    frames.clear();
    for (const callback of due) callback(now);
  }
}
function pointer(host: HTMLElement, type: string, x = 0, y = 0): void {
  host.dispatchEvent(Object.assign(new win.Event(type), { clientX: x, clientY: y }) as unknown as Event);
}
/** Mean opacity (0–255) of the part of the last picture between two shares of its width and height. */
function opacity(fromX: number, toX: number, fromY = 0, toY = 1): number {
  const { data, width, height } = lastImage!;
  let sum = 0;
  let cells = 0;
  for (let y = Math.floor(fromY * height); y < Math.floor(toY * height); y++)
    for (let x = Math.floor(fromX * width); x < Math.floor(toX * width); x++, cells++) sum += data[(y * width + x) * 4 + 3]!;
  return sum / cells;
}
afterEach(() => {
  for (const element of layers.splice(0)) {
    stopEffect(element);
    element.parentElement?.remove();
  }
  frames = new Map();
});

test("veil: the start side stays clear, mirrored in right-to-left text", () => {
  const ltr = layer(1200, 400);
  drawVeil(ltr.layer);
  run(40);
  expect(opacity(0, 0.28)).toBe(0);
  expect(opacity(0.8, 1)).toBeGreaterThan(20);
  stopEffect(ltr.layer);
  const rtl = layer(1200, 400, "rtl");
  drawVeil(rtl.layer);
  run(40);
  expect(opacity(0.73, 1)).toBe(0);
  expect(opacity(0, 0.2)).toBeGreaterThan(20);
});

test("veil: a narrow layer keeps its top clear instead; `none` fills it", () => {
  const { layer: a } = layer(360, 420);
  drawVeil(a);
  run(40);
  expect(opacity(0, 1, 0, 0.28)).toBe(0);
  expect(opacity(0, 0.3, 0.9, 1)).toBeGreaterThan(5);
  drawVeil(a, { fade: "none" });
  run(1);
  expect(opacity(0, 1, 0, 0.28)).toBeGreaterThan(5);
});

test("veil: hidden, it fades out over several frames, then nothing runs and the pointer does not wake it", () => {
  const { layer: a, host } = layer(800, 300);
  drawVeil(a);
  run(40);
  expect(frames.size).toBe(1);
  drawVeil(a, { isActive: false });
  const before = drawn;
  run(100);
  expect(drawn - before).toBeGreaterThan(5);
  expect(frames.size).toBe(0);
  pointer(host, "pointermove", 100, 100);
  expect(frames.size).toBe(0);
});

test("veil: paused, a colour change still blends, then the loop sleeps", () => {
  const { layer: a } = layer(800, 300);
  drawVeil(a, { isPaused: true });
  run(80);
  expect(frames.size).toBe(0);
  const before = drawn;
  drawVeil(a, { isPaused: true, intensity: 0.3 });
  run(80);
  expect(drawn - before).toBeGreaterThan(5);
  expect(frames.size).toBe(0);
});

test("veil: the pointer warms the clear side, and turning it off removes the listeners", () => {
  const { layer: a, host } = layer(800, 300);
  drawVeil(a);
  run(30);
  pointer(host, "pointermove", 60, 150);
  pointer(host, "pointermove", 100, 150);
  run(12);
  expect(opacity(0, 0.25)).toBeGreaterThan(1);
  pointer(host, "pointerleave");
  run(150);
  expect(opacity(0, 0.25)).toBe(0);
  drawVeil(a, { isInteractive: false });
  pointer(host, "pointermove", 100, 150);
  run(12);
  expect(opacity(0, 0.25)).toBe(0);
});

test("veil: an own look receives the strength and scales with the intensity", () => {
  const { layer: a } = layer(800, 300);
  drawVeil(a, { fade: "none", look: () => 1, intensity: 0.5, isInteractive: false });
  run(60);
  expect(a.dataset.look).toBe("custom");
  // Dark text on this layer, so the ceiling for dots is 0.8.
  expect(Math.max(...lastImage!.data.filter((_, i) => i % 4 === 3))).toBeCloseTo(0.5 * 0.8 * 255, -1);
});

test("veil: reduced motion draws one still picture per change and ignores the pointer", () => {
  still = true;
  const { layer: a, host } = layer(800, 300);
  drawVeil(a);
  run(5);
  pointer(host, "pointermove", 100, 100);
  run(5);
  expect(drawn).toBe(1);
  drawVeil(a, { colors: ["red", "blue"] });
  run(5);
  expect(drawn).toBe(2);
});

test("a layer changes from a field to a veil and back without leftovers", () => {
  const { layer: a } = layer(800, 300);
  drawEffect(a, lineField, {});
  drawVeil(a);
  expect(a.querySelectorAll("canvas")).toHaveLength(1);
  drawEffect(a, lineField, {});
  expect(a.querySelectorAll("canvas")).toHaveLength(2);
  stopEffect(a);
  expect(a.childElementCount).toBe(0);
  expect(a.dataset.look).toBeUndefined();
  expect(frames.size).toBe(0);
});

test("spotlight: no canvas and no frame before the pointer enters", () => {
  const { layer: a, host } = layer(600, 200);
  drawSpotlight(a);
  run(5);
  expect(a.querySelector("canvas")).toBeNull();
  expect(drawn).toBe(0);
  expect(frames.size).toBe(0);
  pointer(host, "pointermove", 300, 100);
  expect(frames.size).toBe(1);
  run(10);
  expect(opacity(0.45, 0.55, 0.4, 0.6)).toBeGreaterThan(opacity(0, 0.1) + 10);
});

test("spotlight: sleeps under a resting pointer, wakes to cool, then sleeps cleared", () => {
  const { layer: a, host } = layer(600, 200);
  drawSpotlight(a);
  pointer(host, "pointermove", 300, 100);
  run(200);
  expect(frames.size).toBe(0);
  expect(opacity(0.45, 0.55, 0.4, 0.6)).toBeGreaterThan(10);
  pointer(host, "pointerleave");
  expect(frames.size).toBe(1);
  run(200);
  expect(frames.size).toBe(0);
  const before = drawn;
  drawSpotlight(a, { palette: "ocean" });
  run(5);
  expect(drawn).toBe(before);
});

test("spotlight: `size` widens the light", () => {
  const lit = (size: number) => {
    const { layer: a, host } = layer(600, 200);
    drawSpotlight(a, { size });
    pointer(host, "pointermove", 300, 100);
    run(20);
    const mean = opacity(0, 1);
    stopEffect(a);
    return mean;
  };
  expect(lit(2)).toBeGreaterThan(lit(1) * 1.3);
});

test("spotlight: reduced motion draws no trail; stopping removes the listeners", () => {
  still = true;
  const { layer: a, host } = layer(600, 200);
  drawSpotlight(a);
  pointer(host, "pointermove", 300, 100);
  run(5);
  expect(drawn).toBe(0);
  still = false;
  stopEffect(a);
  pointer(host, "pointermove", 300, 100);
  expect(frames.size).toBe(0);
});

test("theme variables become the colour they have on the layer; other colours pass through", () => {
  const { layer: element } = layer(100, 100);
  element.style.setProperty("--accent", "#123456");
  expect(resolveColors(element, ["var(--accent)", "var( --gone , red)", "#fff"])).toEqual(["#123456", "red", "#fff"]);
  const plain = ["#fff", "red"];
  expect(resolveColors(element, plain)).toBe(plain);
  expect(resolvePalette(element)).toBe("spectrum");
  expect(resolvePalette(element, ["var(--accent)"])).toEqual(["#123456"]);
});

test("aurora and line: at full voice the light stays near its edge on a chip, a composer and a card", () => {
  const top = (field: typeof auroraField, height: number) => {
    const frame = {
      motion: { rotate: 0, pulse: 0, voice: 1, none: 0 },
      thinking: 0,
      active: 1,
      time: 2,
      width: 400,
      height,
      size: 1,
      level: 1,
      soft: true,
      hue: 0,
      band: () => 1,
    } as unknown as EffectFrame;
    const at = field().start(frame);
    // Mean strength along the line at this share of the height above the edge.
    return (share: number) => Array.from({ length: 40 }, (_, i) => at(share * height, i / 40, i)).reduce((sum, value) => sum + value, 0) / 40;
  };
  for (const height of [28, 92, 130]) {
    const aurora = top(auroraField, height);
    expect(aurora(0.1)).toBeGreaterThan(0.6);
    expect(aurora(0.8)).toBeLessThan(0.15);
    expect(top(lineField, height)(0.5)).toBeLessThan(0.06);
  }
});
