// A fake 2D context, frame clock and visibility for the canvas effects in happy-dom: enough to see when something is drawn.
import { vi } from "vitest";
import type { Window } from "happy-dom";

export interface EffectClock {
  /** Pictures put on a canvas so far. */
  readonly drawn: number;
  /** Frames waiting to run: 0 = the page is idle. */
  readonly waiting: number;
  /** Runs `count` display frames, 40 ms apart. */
  run(count: number): void;
  still: boolean;
}

export function installEffects(win: Window, size: { width: number; height: number }): EffectClock {
  let frames = new Map<number, (now: number) => void>();
  let id = 0;
  let now = 1000;
  const clock = {
    drawn: 0,
    still: false,
    get waiting() {
      return frames.size;
    },
    run(count: number) {
      for (let i = 0; i < count; i++) {
        now += 40;
        const due = [...frames.values()];
        frames = new Map();
        for (const callback of due) callback(now);
      }
    },
  };
  vi.stubGlobal("getComputedStyle", win.getComputedStyle.bind(win));
  vi.stubGlobal("devicePixelRatio", 1);
  vi.stubGlobal("matchMedia", (query: string) => ({
    get matches() {
      return query.includes("reduced-motion") && clock.still;
    },
    addEventListener() {},
  }));
  vi.stubGlobal("requestAnimationFrame", (callback: (now: number) => void) => (frames.set(++id, callback), id));
  vi.stubGlobal("cancelAnimationFrame", (n: number) => void frames.delete(n));
  Object.defineProperty(win.HTMLElement.prototype, "clientWidth", { configurable: true, get: () => size.width });
  Object.defineProperty(win.HTMLElement.prototype, "clientHeight", { configurable: true, get: () => size.height });
  Object.defineProperty(win.HTMLCanvasElement.prototype, "getContext", {
    configurable: true,
    value(this: { _context?: unknown }) {
      return (this._context ??= new Proxy(
        {
          canvas: this,
          createImageData: (width: number, height: number) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) }),
          getImageData: () => ({ data: [20, 20, 20, 255] }),
          putImageData: () => void clock.drawn++,
          createConicGradient: () => ({ addColorStop() {} }),
        } as Record<string, unknown>,
        { get: (target, key: string) => target[key] ?? (() => undefined), set: () => true },
      ));
    },
  });
  return clock;
}
