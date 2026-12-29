// `@rivetjs/cdk/effects` generating field: when it draws and when it rests, dissolve and return, error, reduced motion,
// pointer listeners. A fake frame clock and a fake 2D context.
import { Window } from "happy-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const win = new Window();
let frames = new Map<number, (now: number) => void>();
let id = 0;
let now = 1000;
let still = false;
let image: { data: Uint8ClampedArray; width: number; height: number } | undefined;

const context = (canvas: { width: number; height: number }) =>
  new Proxy(
    {
      canvas,
      createImageData: (width: number, height: number) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) }),
      getImageData: () => ({ data: [240, 240, 240, 255] }),
      putImageData: (next: typeof image) => void (image = next),
      clearRect: () => void (image = undefined),
    } as Record<string, unknown>,
    { get: (target, key: string) => target[key] ?? (() => undefined), set: () => true },
  );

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
      return (this._context ??= context(this));
    },
  });
  still = false;
  image = undefined;
});

const { drawGenerating, stopGenerating } = await import("../effects/generating.ts");
const layers: HTMLElement[] = [];
afterEach(() => {
  for (const layer of layers.splice(0)) {
    stopGenerating(layer);
    layer.parentElement?.remove();
  }
  frames.clear();
  vi.unstubAllGlobals();
});

const CELLS = 40 * 25;
function field(): HTMLElement {
  const parent = win.document.createElement("div");
  const layer = win.document.createElement("div") as unknown as HTMLElement;
  parent.append(layer as never);
  Object.defineProperty(layer, "clientWidth", { value: 80 });
  Object.defineProperty(layer, "clientHeight", { value: 50 });
  parent.getBoundingClientRect = () => ({ left: 0, top: 0, width: 80, height: 50 }) as never;
  win.document.body.append(parent);
  layers.push(layer);
  return layer;
}
function run(ms: number): number {
  let ran = 0;
  for (let passed = 0; passed < ms; passed += 40) {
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
function covered(): number {
  let count = 0;
  for (let i = 3; i < image!.data.length; i += 4) if (image!.data[i]) count++;
  return count;
}

test("covers the whole box while it works", () => {
  const layer = field();
  drawGenerating(layer, { progress: 10 });
  run(200);
  expect(image!.width * image!.height).toBe(CELLS);
  expect(covered()).toBe(CELLS);
  expect(layer.parentElement!.hasAttribute("data-revealed")).toBe(false);
});

test("done: dissolves cell by cell, then nothing runs", () => {
  const layer = field();
  drawGenerating(layer, { progress: 100 });
  run(200);
  drawGenerating(layer, { isDone: true });
  run(640);
  expect(covered()).toBeGreaterThan(0);
  expect(covered()).toBeLessThan(CELLS);
  expect(layer.parentElement!.hasAttribute("data-revealed")).toBe(true);
  run(1200);
  expect(image).toBe(undefined);
  expect(frames.size).toBe(0);
  layer.parentElement!.dispatchEvent(new win.Event("pointermove") as never);
  expect(frames.size).toBe(0);
});

test("back to work: the field returns over the content", () => {
  const layer = field();
  drawGenerating(layer, { isDone: true });
  expect(layer.parentElement!.hasAttribute("data-revealed")).toBe(true);
  run(100);
  expect(frames.size).toBe(0);
  drawGenerating(layer, { isDone: false });
  run(400);
  expect(covered()).toBeLessThan(CELLS);
  expect(layer.parentElement!.hasAttribute("data-revealed")).toBe(true);
  run(800);
  expect(covered()).toBe(CELLS);
  expect(layer.parentElement!.hasAttribute("data-revealed")).toBe(false);
});

test("error: calms down and rests with its last picture; a retry goes on", () => {
  const layer = field();
  drawGenerating(layer, { progress: 40 });
  run(200);
  drawGenerating(layer, { progress: 40, isError: true });
  run(4000);
  expect(frames.size).toBe(0);
  expect(covered()).toBe(CELLS);
  drawGenerating(layer, { progress: 40 });
  expect(run(200)).toBeGreaterThan(2);
});

test("reduced motion: one picture per change, no loop", () => {
  still = true;
  const layer = field();
  drawGenerating(layer, { progress: 10 });
  expect(run(400)).toBe(1);
  expect(covered()).toBe(CELLS);
  drawGenerating(layer, { progress: 60 });
  expect(run(400)).toBe(1);
  drawGenerating(layer, { isDone: true });
  run(400);
  expect(frames.size).toBe(0);
  expect(layer.parentElement!.hasAttribute("data-revealed")).toBe(true);
});

test("stop removes the canvas and what it wrote on the parent", () => {
  const layer = field();
  drawGenerating(layer);
  run(100);
  drawGenerating(layer, { isDone: true });
  run(200);
  stopGenerating(layer);
  expect(layer.querySelector("canvas")).toBe(null);
  expect(layer.parentElement!.hasAttribute("data-revealed")).toBe(false);
  expect(layer.parentElement!.style.getPropertyValue("--generating-reveal")).toBe("");
});
