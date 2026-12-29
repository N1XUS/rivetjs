// A hand-driven display clock and a stand-in 2D context for the suites of drawn components (happy-dom draws nothing).
import type { Window } from "happy-dom";

export interface EffectClock {
  /** Frames that wait to run: 0 = nothing is drawing. */
  readonly pending: number;
  /** Runs `ms` of display frames, 20 ms apart. */
  run(ms: number): void;
  /** What `matchMedia("(prefers-reduced-motion: reduce)")` answers. */
  isReduced: boolean;
}

export function installEffectClock(win: Window, size = { width: 300, height: 200 }): EffectClock {
  const g = globalThis as Record<string, unknown>;
  const frames = new Map<number, (now: number) => void>();
  let id = 0;
  let now = 1000;
  const clock = {
    isReduced: false,
    get pending() {
      return frames.size;
    },
    run(ms: number) {
      for (let passed = 0; passed < ms; passed += 20) {
        now += 20;
        const due = [...frames.values()];
        frames.clear();
        for (const callback of due) callback(now);
      }
    },
  };
  g.requestAnimationFrame = (callback: (now: number) => void) => (frames.set(++id, callback), id);
  g.cancelAnimationFrame = (n: number) => void frames.delete(n);
  g.getComputedStyle = win.getComputedStyle.bind(win);
  g.devicePixelRatio = 1;
  // The loop hands an exception of a drawing to `reportError`: here it fails the test with its own message.
  g.reportError = (error: unknown) => {
    throw error;
  };
  g.matchMedia = (query: string) => ({
    get matches() {
      return clock.isReduced && query.includes("reduce");
    },
    addEventListener() {},
    removeEventListener() {},
  });
  Object.defineProperty(win.document, "timeline", {
    configurable: true,
    value: {
      get currentTime() {
        return now;
      },
    },
  });
  const contextOf = (canvas: unknown) =>
    new Proxy({} as Record<string, unknown>, {
      get: (_, key) =>
        key === "canvas"
          ? canvas
          : key === "createImageData"
            ? (width: number, height: number) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) })
            : key === "getImageData"
              ? () => ({ data: [20, 20, 20, 255] })
              : () => undefined,
      set: () => true,
    });
  Object.defineProperty(win.HTMLCanvasElement.prototype, "getContext", {
    configurable: true,
    value(this: { _context?: unknown }) {
      return (this._context ??= contextOf(this));
    },
  });
  Object.defineProperty(win.HTMLCanvasElement.prototype, "toDataURL", { configurable: true, value: () => "data:image/png;base64," });
  Object.defineProperty(win.HTMLElement.prototype, "clientWidth", { configurable: true, get: () => size.width });
  Object.defineProperty(win.HTMLElement.prototype, "clientHeight", { configurable: true, get: () => size.height });
  win.HTMLElement.prototype.getBoundingClientRect = () =>
    ({ x: 0, y: 0, left: 0, top: 0, right: size.width, bottom: size.height, width: size.width, height: size.height }) as never;
  return clock;
}
