// `@rivetjs/cdk/effects` wave: pull / release / cancel, when the views change, refusal, queue, sync from outside, the light
// path, reduced motion, cleanup. A fake frame clock and a fake 2D context; the picture itself is checked in the browser.
import { Window } from "happy-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const win = new Window();
let frames = new Map<number, (now: number) => void>();
let id = 0;
let now = 1000;
let still = false;
let vendor = "Google Inc.";
let paints = 0;

const context = (canvas: { width: number; height: number }) =>
  new Proxy(
    {
      canvas,
      createImageData: (width: number, height: number) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) }),
      getImageData: () => ({ data: [20, 20, 20, 255] }),
      putImageData: () => void paints++,
    } as Record<string, unknown>,
    { get: (target, key: string) => target[key] ?? (() => undefined), set: () => true },
  );

let wave: typeof import("../effects/wave.ts");
const hosts: HTMLElement[] = [];
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  vi.stubGlobal("window", win);
  vi.stubGlobal("document", win.document);
  vi.stubGlobal("Element", win.Element);
  vi.stubGlobal("KeyboardEvent", win.KeyboardEvent);
  vi.stubGlobal("MouseEvent", win.MouseEvent);
  vi.stubGlobal("innerWidth", 800);
  vi.stubGlobal("innerHeight", 600);
  vi.stubGlobal("getComputedStyle", win.getComputedStyle.bind(win));
  vi.stubGlobal("navigator", {
    get vendor() {
      return vendor;
    },
  });
  vi.stubGlobal("performance", { now: () => now });
  vi.stubGlobal("devicePixelRatio", 1);
  vi.stubGlobal("matchMedia", () => ({
    get matches() {
      return still;
    },
    addEventListener() {},
  }));
  vi.stubGlobal("requestAnimationFrame", (cb: (now: number) => void) => (frames.set(++id, cb), id));
  vi.stubGlobal("cancelAnimationFrame", (n: number) => void frames.delete(n));
  Object.defineProperty(win.document, "timeline", { configurable: true, value: undefined });
  Object.defineProperty(win.HTMLCanvasElement.prototype, "getContext", {
    configurable: true,
    value(this: { width: number; height: number; _context?: unknown }) {
      return (this._context ??= context(this));
    },
  });
  Object.defineProperty(win.HTMLCanvasElement.prototype, "toDataURL", { configurable: true, value: () => "data:image/png;base64," });
  still = false;
  vendor = "Google Inc.";
  paints = 0;
  wave = await import("../effects/wave.ts");
});
afterEach(() => {
  for (const host of hosts.splice(0)) {
    wave.stopWave(host);
    host.remove();
  }
  frames.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function host(box = { left: 0, top: 0 }): HTMLElement {
  const element = win.document.createElement("div") as unknown as HTMLElement;
  element.innerHTML = `<div data-wave-content><div data-wave-view tabindex="-1"><button>a</button></div><div data-wave-view tabindex="-1" inert>b</div></div><div data-wave-light></div>`;
  Object.defineProperty(element, "clientWidth", { value: 200 });
  Object.defineProperty(element, "clientHeight", { value: 100 });
  Object.defineProperty(element.firstElementChild!, "offsetWidth", { value: 256 });
  element.getBoundingClientRect = () => ({ ...box, width: 200, height: 100, right: box.left + 200, bottom: box.top + 100 }) as DOMRect;
  win.document.body.append(element as never);
  hosts.push(element);
  return element;
}
const viewsOf = (element: HTMLElement) => [...element.querySelectorAll<HTMLElement>("[data-wave-view]")];
const shown = (element: HTMLElement) => (viewsOf(element)[0]!.hasAttribute("inert") ? "to" : "from");
const content = (element: HTMLElement) => element.firstElementChild as HTMLElement;
function run(ms: number, step = 16): void {
  for (let passed = 0; passed < ms; passed += step) {
    now += step;
    const due = [...frames.values()];
    frames.clear();
    for (const callback of due) callback(now);
  }
}

test("nothing is created before the first wave", () => {
  const element = host();
  wave.syncWave(element, false);
  wave.releaseWave(element);
  wave.cancelWave(element);
  expect(element.querySelector("canvas, svg")).toBe(null);
  expect(frames.size).toBe(0);
});

test("a held wave pulls and waits; release sends the front out, then everything is cleared", () => {
  const element = host();
  const onSwap = vi.fn();
  expect(wave.startWave(element, { x: 100, y: 90, halfWidth: 40, held: true, onSwap })).toBe(true);
  run(1000);
  expect(onSwap).not.toHaveBeenCalled();
  expect(shown(element)).toBe("from");
  expect(content(element).style.transform).toMatch(/^scaleY\(/);
  expect(wave.isWaveBusy(element)).toBe(true);
  expect(wave.releaseWave(element)).toBe(true);
  run(40);
  expect(onSwap).toHaveBeenCalledTimes(1);
  expect(shown(element)).toBe("to");
  const view = viewsOf(element)[1]!;
  expect(view.style.maskImage).toContain("radial-gradient");
  run(900);
  expect(wave.isWaveBusy(element)).toBe(false);
  expect(content(element).style.filter).toBe("");
  expect(view.style.maskImage).toBe("");
  run(900);
  expect(element.hasAttribute("data-waving")).toBe(false);
  expect(frames.size).toBe(0);
});

test("the content moves up and down, never across, wherever the wave starts and whatever the screen does to colours", () => {
  for (const [x, y] of [
    [100, 95],
    [195, 50],
    [100, 50],
    [10, 10],
  ] as const) {
    const element = host();
    let bent = 0;
    wave.startWave(element, { x, y, held: true });
    for (let i = 0; i < 50; i++) {
      if (i === 25) wave.releaseWave(element);
      run(16);
      expect(content(element).style.transform).toMatch(/^(scaleY\([\d.]+\))?$/);
      // Every map goes into alpha before anything is added up: no colour of a matrix is ever used.
      for (const node of element.querySelectorAll('feColorMatrix[result$="-shift"], feColorMatrix[result$="-smear"]')) {
        const values = node.getAttribute("values")!.split(" ").map(Number);
        expect(values.length).toBe(20);
        expect(values.slice(0, 16).every((value) => value === 0)).toBe(true);
        bent = Math.max(bent, Math.abs(values[16]!));
      }
      const moves = [...element.querySelectorAll("feDisplacementMap")];
      const backs = [...element.querySelectorAll("feOffset")];
      expect(moves.length).toBe(3);
      moves.forEach((move, n) => {
        // Across reads black: half the scale, in whole pixels, taken back. Up and down reads alpha, which has no colour profile.
        expect(move.getAttribute("xChannelSelector")).toBe("R");
        expect(move.getAttribute("yChannelSelector")).toBe("A");
        expect(Number(backs[n]!.getAttribute("dx"))).toBe(-Number(move.getAttribute("scale")) / 2);
        expect(Number.isInteger(Number(backs[n]!.getAttribute("dx")))).toBe(true);
      });
    }
    expect(bent).toBeGreaterThan(0.1);
  }
});

test("a quick press still takes a short pull first", () => {
  const element = host();
  wave.startWave(element, { x: 0, y: 0, held: true });
  wave.releaseWave(element);
  run(150);
  expect(shown(element)).toBe("from");
  run(100);
  expect(shown(element)).toBe("to");
});

test("cancel springs back without a change; release in the same task wins", () => {
  const element = host();
  const onSwap = vi.fn();
  wave.startWave(element, { x: 0, y: 50, held: true, onSwap });
  run(300);
  wave.cancelWave(element);
  run(1500);
  expect(onSwap).not.toHaveBeenCalled();
  expect(shown(element)).toBe("from");
  expect(element.hasAttribute("data-waving")).toBe(false);

  wave.startWave(element, { x: 0, y: 50, held: true, onSwap });
  run(300);
  wave.cancelWave(element);
  wave.releaseWave(element);
  run(50);
  expect(onSwap).toHaveBeenCalledTimes(1);
});

test("pressed again while it springs back: pulls on", () => {
  const element = host();
  wave.startWave(element, { x: 0, y: 50, held: true });
  run(200);
  wave.cancelWave(element);
  run(32);
  expect(wave.startWave(element, { x: 0, y: 50, held: true })).toBe(true);
  run(400);
  wave.releaseWave(element);
  run(50);
  expect(shown(element)).toBe("to");
});

test("a refused change springs back; the next change starts where it was asked", () => {
  const element = host();
  wave.startWave(element, { x: 10, y: 20, onSwap: () => false });
  run(1500);
  expect(shown(element)).toBe("from");
  expect(element.hasAttribute("data-waving")).toBe(false);
  wave.syncWave(element, true);
  expect(content(element).style.transformOrigin).toBe("218px 108px"); // 200 - 10 + 28, 100 - 20 + 28
  run(400);
  expect(shown(element)).toBe("to");
});

test("a press while the front crosses waits; two of them cancel each other out", () => {
  const element = host();
  wave.startWave(element, { x: 0, y: 0 });
  run(400);
  expect(shown(element)).toBe("to");
  expect(wave.startWave(element, { x: 0, y: 0 })).toBe(false);
  run(1100);
  expect(shown(element)).toBe("from");
  expect(wave.isWaveBusy(element)).toBe(true);
  wave.startWave(element, { x: 0, y: 0 });
  wave.startWave(element, { x: 0, y: 0 });
  run(3000);
  expect(shown(element)).toBe("from");
});

test("sync: goes to the state, turns back before the views changed, waits for a running front", () => {
  const element = host();
  wave.syncWave(element, true, { origin: "end" });
  run(100);
  wave.syncWave(element, false);
  run(1500);
  expect(shown(element)).toBe("from");
  wave.syncWave(element, true);
  run(400);
  expect(shown(element)).toBe("to");
  wave.syncWave(element, false);
  run(1200);
  expect(shown(element)).toBe("from");
});

test("sync: a press while a change of the owner waits tells the owner, so both end on the same view", () => {
  const element = host();
  let isActive = true;
  wave.syncWave(element, true);
  run(400);
  isActive = false;
  wave.syncWave(element, isActive);
  wave.startWave(element, { x: 0, y: 0, onSwap: () => void (isActive = !isActive) });
  run(3000);
  expect(isActive).toBe(true);
  expect(shown(element)).toBe("to");
});

test("sync: out of sight the views change at once", () => {
  const element = host({ left: 0, top: 5000 });
  wave.syncWave(element, true);
  expect(shown(element)).toBe("to");
  expect(element.querySelector("canvas, svg")).toBe(null);
});

test("without frames (hidden tab) the change still happens", () => {
  const element = host();
  const onSwap = vi.fn();
  wave.startWave(element, { x: 0, y: 0, onSwap });
  vi.advanceTimersByTime(800);
  expect(onSwap).toHaveBeenCalledTimes(1);
  expect(shown(element)).toBe("to");
  expect(element.hasAttribute("data-waving")).toBe(false);
});

test("focus inside the old view moves to the new one", () => {
  const element = host();
  element.querySelector("button")!.focus();
  wave.startWave(element, { x: 0, y: 0 });
  run(400);
  expect(document.activeElement).toBe(viewsOf(element)[1]);
});

test("full path: one filter per host with its own id, removed with the host", () => {
  const [a, b] = [host(), host()];
  for (const element of [a, b]) wave.startWave(element, { x: 0, y: 0 });
  run(50);
  const ids = [a, b].map((element) => element.querySelector("filter")!.id);
  expect(new Set(ids).size).toBe(2);
  expect(content(a).style.filter).toContain(ids[0]);
  wave.stopWave(a);
  expect(a.querySelector("canvas, svg")).toBe(null);
  expect(content(a).style.filter).toBe("");
  expect(b.querySelector("filter")).not.toBe(null);
});

test("reduced motion: no pull, the views change on the press", () => {
  still = true;
  const element = host();
  expect(wave.startWave(element, { x: 0, y: 0, held: true })).toBe(false);
  expect(element.hasAttribute("data-waving")).toBe(false);
  const onSwap = vi.fn();
  wave.startWave(element, { x: 0, y: 0, onSwap });
  expect(onSwap).toHaveBeenCalledTimes(1);
  expect(shown(element)).toBe("to");
  expect(element.querySelector("canvas, svg")).toBe(null);
  expect(frames.size).toBe(0);
});

test("origins follow the text direction and shares of the box", () => {
  const element = host();
  expect(wave.waveOriginOf(element)).toEqual({ x: 100, y: 50 });
  expect(wave.waveOriginOf(element, "start")).toEqual({ x: 0, y: 50 });
  expect(wave.waveOriginOf(element, { x: 1, y: 0.4 })).toEqual({ x: 200, y: 40 });
  element.style.direction = "rtl";
  expect(wave.waveOriginOf(element, "start")).toEqual({ x: 200, y: 50 });
});

// Last in this file: which path the page takes is decided once for the page and only ever goes to light.
test("five late frames: the running wave keeps its filter, the next one is light (blur and stretch)", () => {
  const element = host();
  wave.startWave(element, { x: 0, y: 0 });
  run(400, 50);
  expect(content(element).style.filter).toContain("url(");
  run(3000, 50);
  paints = 0;
  const other = host();
  wave.startWave(other, { x: 0, y: 0, held: true });
  run(300);
  expect(other.querySelector("svg")).toBe(null);
  expect(viewsOf(other)[0]!.style.filter).toMatch(/^blur/);
  wave.releaseWave(other);
  run(200);
  expect(viewsOf(other)[1]!.style.transform).toMatch(/^scale/);
  expect(paints).toBeGreaterThan(5);
});
