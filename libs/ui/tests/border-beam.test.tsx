// DOM-target suite: BorderBeam with live props on the real engine: the CSS rings hand over to the canvas and back, one
// drawing is updated in place, unmount stops it. A fake frame clock and 2D context stand in for the browser's.
import { afterEach, expect, test, vi } from "vitest";
import { signal } from "@rivetjs/reactivity";
import { installDom } from "./install-dom.ts";

const win = installDom();
const frames = new Map<number, (now: number) => void>();
let id = 0;
let now = 1000;
vi.stubGlobal("getComputedStyle", win.getComputedStyle.bind(win));
vi.stubGlobal("devicePixelRatio", 1);
vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {} }));
vi.stubGlobal("requestAnimationFrame", (callback: (now: number) => void) => (frames.set(++id, callback), id));
vi.stubGlobal("cancelAnimationFrame", (n: number) => void frames.delete(n));
const contextOf = (canvas: unknown) =>
  new Proxy({} as Record<string, unknown>, {
    get: (_, key) =>
      key === "canvas"
        ? canvas
        : key === "createImageData"
          ? (width: number, height: number) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) })
          : key === "getImageData"
            ? () => ({ data: [20, 20, 20, 255] })
            : key === "createConicGradient"
              ? () => ({ addColorStop() {} })
              : () => undefined,
    set: () => true,
  });
Object.defineProperty(win.HTMLCanvasElement.prototype, "getContext", {
  configurable: true,
  value(this: unknown) {
    return contextOf(this);
  },
});
Object.defineProperty(win.HTMLElement.prototype, "clientWidth", { configurable: true, value: 300 });
Object.defineProperty(win.HTMLElement.prototype, "clientHeight", { configurable: true, value: 100 });

const { render } = await import("@rivetjs/runtime/testing");
const { BorderBeam } = await import("../src/components/border-beam/index.ts");
const drain = async () => {
  for (let i = 0; i < 5; i++) await new Promise((resolve) => setTimeout(resolve, 0));
};
/** Runs display frames, 40 ms apart, until the loop sleeps (at most `limit`). */
const run = (limit: number) => {
  let count = 0;
  while (frames.size && count < limit) {
    now += 40;
    const due = [...frames.values()];
    frames.clear();
    for (const callback of due) callback(now);
    count++;
  }
  return count;
};
afterEach(() => frames.clear());

test("a static glow never touches the drawing engine", async () => {
  const r = render(() => <BorderBeam look="glow" />);
  await drain();
  expect(frames.size).toBe(0);
  expect(r.container.querySelector("canvas")).toBeNull();
  r.unmount();
});

test("live look and status update one drawing; glow puts it to sleep; unmount stops it", async () => {
  const look = signal<"dither" | "pixel" | "glow">("dither");
  const status = signal<"active" | "error">("active");
  const r = render(() => <BorderBeam look={look()} status={status()} />);
  await drain();
  const host = r.container.querySelector<HTMLElement>(".effect__canvas")!;
  const glow = () => r.container.querySelector<HTMLElement>(".effect-beam__glow");
  const canvas = host.querySelector("canvas");
  expect(canvas).not.toBeNull();
  // As the server renders it: a live prop adds nothing before it changes.
  expect(glow()).toBeNull();
  run(10);
  expect(host.dataset.look).toBe("dither");

  look.set("pixel");
  status.set("error");
  await drain();
  run(3);
  expect(host.dataset.look).toBe("pixel");
  expect(host.querySelector("canvas")).toBe(canvas);
  expect(r.container.querySelector<HTMLElement>(".effect-beam")!.dataset.status).toBe("error");

  status.set("active");
  look.set("glow");
  await drain();
  expect(glow()!.dataset.hidden).toBeUndefined();
  expect(r.container.querySelector(".effect__canvas")).toBe(host);
  expect(run(200)).toBeLessThan(200);
  expect(frames.size).toBe(0);

  look.set("dither");
  await drain();
  expect(frames.size).toBe(1);
  expect(glow()!.dataset.hidden).toBe("true");
  r.unmount();
  expect(frames.size).toBe(0);
});
