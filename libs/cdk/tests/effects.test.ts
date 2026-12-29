// `@rivetjs/cdk/effects`: when frames run and when they stop, blending, the reach of a field, reduced motion. A fake frame
// clock and a fake 2D context; pixels are checked in the browser by the docs examples.
import { Window } from "happy-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const win = new Window();
let frames = new Map<number, (now: number) => void>();
let id = 0;
let now = 1000;
let still = false;
let drawn = 0;
let lastImage: { data: Uint8ClampedArray; width: number; height: number } | undefined;
let strokes = 0;

const context = (canvas: { width: number; height: number }) =>
  new Proxy(
    {
      canvas,
      createImageData: (width: number, height: number) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) }),
      getImageData: () => ({ data: [20, 20, 20, 255] }),
      putImageData: (image: typeof lastImage) => {
        drawn++;
        lastImage = image;
      },
      createConicGradient: () => ({ addColorStop() {} }),
      stroke: () => void strokes++,
    } as Record<string, unknown>,
    { get: (target, key: string) => target[key] ?? (() => undefined), set: () => true },
  );

beforeEach(() => {
  vi.stubGlobal("window", win);
  vi.stubGlobal("document", win.document);
  vi.stubGlobal("getComputedStyle", win.getComputedStyle.bind(win));
  vi.stubGlobal("devicePixelRatio", 1);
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
      return (this._context ??= context(this));
    },
  });
  still = false;
  drawn = 0;
  strokes = 0;
  lastImage = undefined;
});

const { auroraField, beamField, drawEffect, orbField, stopEffect } = await import("../effects/index.ts");

const layers: HTMLElement[] = [];
function layer(width = 300, height = 100): HTMLElement {
  const element = win.document.createElement("div") as unknown as HTMLElement;
  Object.defineProperty(element, "clientWidth", { value: width });
  Object.defineProperty(element, "clientHeight", { value: height });
  win.document.body.append(element as never);
  layers.push(element);
  return element;
}
/** Runs `count` display frames, 40 ms apart; returns how many callbacks ran. */
function run(count: number): number {
  let ran = 0;
  for (let i = 0; i < count; i++) {
    now += 40;
    const due = [...frames.values()];
    frames.clear();
    for (const callback of due) {
      ran++;
      callback(now);
    }
  }
  return ran;
}
afterEach(() => {
  for (const element of layers.splice(0)) {
    stopEffect(element);
    element.remove();
  }
  frames = new Map();
});

test("all layers share one frame request, and stopping the last one cancels it", () => {
  const a = layer();
  const b = layer();
  drawEffect(a, beamField, { motion: "rotate" });
  drawEffect(b, auroraField, { motion: "voice" });
  expect(frames.size).toBe(1);
  run(3);
  expect(frames.size).toBe(1);
  expect(drawn).toBe(6);
  stopEffect(a);
  expect(frames.size).toBe(1);
  stopEffect(b);
  expect(frames.size).toBe(0);
  expect(a.querySelector("canvas")).toBeNull();
});

test("updating keeps the canvases; another field replaces them", () => {
  const a = layer();
  drawEffect(a, beamField, {});
  const canvas = a.querySelector("canvas");
  drawEffect(a, beamField, { status: "error" });
  expect(a.querySelector("canvas")).toBe(canvas);
  drawEffect(a, auroraField, {});
  expect(a.querySelector("canvas")).not.toBe(canvas);
  expect(a.querySelectorAll("canvas")).toHaveLength(2);
});

test("a hidden effect fades out and then schedules nothing; showing it wakes the loop", () => {
  const a = layer();
  drawEffect(a, beamField, { motion: "rotate" });
  run(20);
  drawEffect(a, beamField, { motion: "rotate", isActive: false });
  const before = drawn;
  run(100);
  // Faded over several frames, not cut.
  expect(drawn - before).toBeGreaterThan(5);
  expect(frames.size).toBe(0);
  drawEffect(a, beamField, { motion: "rotate" });
  expect(frames.size).toBe(1);
});

test("a result tints the light, holds, then the loop ends by itself", () => {
  const a = layer();
  drawEffect(a, beamField, { motion: "rotate" });
  run(20);
  drawEffect(a, beamField, { motion: "rotate", status: "success" });
  run(20);
  expect(frames.size).toBe(1);
  run(150);
  expect(frames.size).toBe(0);
});

test("paused: changes still blend, then nothing runs", () => {
  const a = layer();
  drawEffect(a, beamField, { motion: "rotate", isPaused: true });
  run(100);
  expect(drawn).toBeGreaterThan(3);
  expect(frames.size).toBe(0);
});

test("reduced motion draws one frame per change", () => {
  still = true;
  const a = layer();
  drawEffect(a, beamField, { motion: "rotate" });
  run(10);
  expect(drawn).toBe(1);
  expect(frames.size).toBe(0);
  drawEffect(a, beamField, { motion: "rotate", status: "error" });
  run(10);
  expect(drawn).toBe(2);
});

test("a theme switch wakes a sleeping light: paused and with reduced motion", async () => {
  vi.stubGlobal("MutationObserver", win.MutationObserver);
  const root = win.document.documentElement;
  try {
    const paused = layer();
    drawEffect(paused, beamField, { motion: "rotate", isPaused: true });
    run(100);
    expect(frames.size).toBe(0);
    const before = drawn;
    root.setAttribute("data-theme", "dark");
    await win.happyDOM.waitUntilComplete();
    expect(frames.size).toBe(1);
    run(100);
    expect(drawn).toBeGreaterThan(before);
    expect(frames.size).toBe(0);

    stopEffect(paused);
    root.removeAttribute("data-theme");
    await win.happyDOM.waitUntilComplete();
    expect(frames.size).toBe(0);
  } finally {
    root.removeAttribute("data-theme");
  }
});

test("frames closer than the dot rate are skipped", () => {
  const a = layer();
  drawEffect(a, beamField, { motion: "rotate" });
  run(1);
  const before = drawn;
  for (let i = 0; i < 4; i++) {
    now += 8;
    const due = [...frames.values()];
    frames.clear();
    due.forEach((callback) => callback(now));
  }
  expect(drawn - before).toBe(1);
});

test("the edge line is a stroke, not cells, and the middle of a large box stays empty", () => {
  const a = layer(800, 600);
  drawEffect(a, beamField, { motion: "none", look: "dither" });
  run(40);
  expect(strokes).toBeGreaterThan(0);
  const { data, width, height } = lastImage!;
  expect(data[(Math.floor(height / 2) * width + Math.floor(width / 2)) * 4 + 3]).toBe(0);
  expect(data.some((value, i) => i % 4 === 3 && value > 0)).toBe(true);
});

test("a very large layer gets larger dots instead of more of them", () => {
  const a = layer(2400, 1400);
  drawEffect(a, auroraField, { look: "dither" });
  run(1);
  expect(lastImage!.width * lastImage!.height).toBeLessThanOrEqual(44_000);
});

test("an own look decides the opacity of every lit cell", () => {
  const a = layer();
  const seen = new Set<number>();
  drawEffect(a, beamField, {
    motion: "none",
    look: (strength) => {
      seen.add(strength);
      return 0.5;
    },
  });
  run(40);
  expect(a.dataset.look).toBe("custom");
  expect(Math.min(...seen)).toBeGreaterThan(0);
  expect(Math.max(...seen)).toBeLessThanOrEqual(1);
  expect(new Set(lastImage!.data.filter((_, i) => i % 4 === 3))).toEqual(new Set([0, 128]));
});

test("a look that throws stops only its own effect, and the error is reported", () => {
  const reported: unknown[] = [];
  vi.stubGlobal("reportError", (error: unknown) => reported.push(error));
  const error = new Error("look");
  drawEffect(layer(), beamField, {
    motion: "rotate",
    look: () => {
      throw error;
    },
  });
  drawEffect(layer(), beamField, { motion: "rotate" });
  run(3);
  expect(reported).toEqual([error]);
  const before = drawn;
  run(3);
  expect(drawn).toBeGreaterThan(before);
});

test("orb states melt into each other and keep drawing", () => {
  const a = layer(200, 200);
  drawEffect(a, orbField, { state: "listening", voice: () => ({ level: 0.5, bands: [0.5, 0.5, 0.5, 0.5, 0.5] }) });
  run(30);
  const listening = lastImage!.data.slice();
  drawEffect(a, orbField, { state: "thinking" });
  run(1);
  const next = lastImage!.data;
  let same = 0;
  for (let i = 3; i < next.length; i += 4) if (next[i]! > 0 === listening[i]! > 0) same++;
  // One frame later the picture is still nearly the old one.
  expect(same / (next.length / 4)).toBeGreaterThan(0.9);
  expect(frames.size).toBe(1);
});

test("a bare layer needs no stylesheet: canvases overlap and carry their look", () => {
  const a = layer();
  drawEffect(a, beamField, { look: "pixel" });
  run(1);
  const canvases = [...a.querySelectorAll("canvas")];
  expect(canvases.length).toBe(3);
  for (const canvas of canvases) expect(canvas.style.position).toBe("absolute");
  const [under, sharp] = canvases as [HTMLCanvasElement, HTMLCanvasElement];
  expect(under.style.filter).toBe("blur(9px)");
  expect(sharp.style.imageRendering).toBe("pixelated");
  expect(sharp.style.mask).toContain("repeating-linear-gradient");
  drawEffect(a, beamField, { look: "glow" });
  run(1);
  expect(under.style.filter).toBe("");
  expect(sharp.style.mask).toBe("");
});
