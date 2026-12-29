// DOM suite: where the light goes under a pointer, how it comes back, and when the device takes over or hands back.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { installDom } from "./install-dom.ts";

const win = installDom();
const { render } = await import("@rivetjs/runtime/testing");
const { HoloCard } = await import("../src/components/holo-card/index.ts");
const { trackHoloOrientation } = await import("../src/components/holo-card/holo-card-gyro.ts");

const pointer = (element: Element, type: string, x = 0, y = 0) =>
  element.dispatchEvent(Object.assign(new win.Event(type, { bubbles: true }), { pointerType: "mouse", clientX: x, clientY: y }) as unknown as Event);
const light = (card: HTMLElement) =>
  ["pointer-x", "pointer-y", "background-x", "background-y", "opacity"].map((name) => Number(card.style.getPropertyValue(`--holo-card-${name}`)));

test("the light follows the pointer, stops at the edges and goes back to the middle; one measure per move", () => {
  const r = render(() => <HoloCard />);
  const card = r.container.querySelector("div")!;
  const size = { left: 20, top: 10, width: 200, height: 100 };
  let reads = 0;
  card.getBoundingClientRect = () => (reads++, size as DOMRect);
  pointer(card, "pointermove", 70, 85);
  expect(light(card)).toEqual([25, 75, 43.5, 58.5, 1]);
  expect(card.getAttribute("data-active")).toBe("true");
  pointer(card, "pointermove", 900, -50);
  expect(light(card)).toEqual([100, 0, 63, 33, 1]);
  expect(reads).toBe(2);
  pointer(card, "pointerleave");
  expect(light(card)).toEqual([50, 50, 50, 50, 0]);
  expect(card.hasAttribute("data-active")).toBe(false);
  // A card without a size, such as one in a closed panel.
  size.width = 0;
  pointer(card, "pointermove", 70, 85);
  expect(card.hasAttribute("data-active")).toBe(false);
  r.unmount();
});

let intersect: IntersectionObserverCallback;
let frames: FrameRequestCallback[] = [];
beforeEach(() => {
  frames = [];
  const motion = Object.assign(new win.EventTarget(), { matches: false }) as unknown as MediaQueryList;
  vi.spyOn(window, "matchMedia").mockReturnValue(motion);
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => frames.push(callback));
  vi.stubGlobal("cancelAnimationFrame", () => (frames = []));
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: IntersectionObserverCallback) {
        intersect = callback;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const reading = (beta: number, gamma: number) => window.dispatchEvent(Object.assign(new win.Event("deviceorientation"), { beta, gamma }) as unknown as Event);
const paint = (times = 1) => {
  for (let i = 0; i < times; i++) for (const callback of frames.splice(0)) callback(0);
};

test("a screen that was rotated starts from a new rest; a card that the app disables lies flat and asks for no frame", () => {
  const element = document.createElement("div");
  const write = vi.fn();
  let isEnabled = true;
  const tracker = trackHoloOrientation(element, write, () => isEnabled);
  intersect([{ target: element, isIntersecting: true } as unknown as IntersectionObserverEntry], {} as IntersectionObserver);
  const screen = { angle: 0 };
  Object.defineProperty(window.screen, "orientation", { configurable: true, value: screen });
  reading(40, 0);
  reading(40, 25);
  paint(60);
  expect(write).toHaveBeenLastCalledWith(element, 100, 50, 1);
  expect(frames).toHaveLength(0);
  screen.angle = 90;
  reading(40, 25);
  paint();
  expect(write).toHaveBeenLastCalledWith(element, 50, 50, 1);
  isEnabled = false;
  reading(60, 0);
  expect(write).toHaveBeenLastCalledWith(element, 50, 50, 0);
  expect(element.hasAttribute("data-active")).toBe(false);
  expect(tracker.active()).toBe(false);
  expect(frames).toHaveLength(0);
  tracker.dispose();
  tracker.dispose();
});
