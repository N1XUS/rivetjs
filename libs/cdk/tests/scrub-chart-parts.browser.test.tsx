// `@rivetjs/cdk/scrub-chart` in Chromium where its files meet: a finger of two that leaves, a press the system takes, keys, a page that moves.
import { afterEach, expect, it } from "vitest";
import { attachScrubChart, type ScrubChartOptions, type ScrubReading } from "../scrub-chart/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  host?.remove();
});

/** Eleven points, 30 px apart in a box of 300 × 100. */
const points = Array.from({ length: 11 }, (_, i) => ({ x: i / 10, y: i % 2 ? 0.2 : 0.8 }));

function mount(options: Partial<ScrubChartOptions> = {}, without?: string) {
  host = document.createElement("div");
  host.innerHTML = `<style>[data-scrub-plot]{position:relative;width:300px;height:100px}[data-scrub-range],[data-scrub-range]>div,[data-scrub-range]>div>div{position:absolute;inset:0}[data-scrub-range],[data-scrub-range]>div{overflow:hidden}[data-scrub-line]{position:absolute;inset:0;width:100%;height:100%}[data-scrub-mark]{position:absolute;left:0;top:0;bottom:0;width:0}[data-scrub-dot]{position:absolute;left:0;top:0}</style>
<div data-scrub-chart><div data-scrub-plot><svg data-scrub-line></svg><div data-scrub-range><div><div></div></div></div><div data-scrub-mark="from"><i data-scrub-dot></i></div><div data-scrub-mark="to"><i data-scrub-dot></i></div><input data-scrub-input type="range" min="0" max="10" value="10"></div></div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-scrub-chart]")!;
  if (without) for (const part of root.querySelectorAll(without)) part.remove();
  const seen: (ScrubReading | null)[] = [];
  const settings: ScrubChartOptions = {
    points,
    valueText: (now) => (now.from === undefined ? `${now.index}` : `${now.from} to ${now.index}`),
    ...options,
    onScrub: (now) => seen.push(now),
  };
  const chart = attachScrubChart(root, settings);
  detach = () => chart.destroy();
  const find = <T extends Element>(selector: string) => root.querySelector<T>(selector)!;
  return { root, chart, settings, seen, plot: find<HTMLElement>("[data-scrub-plot]"), input: find<HTMLInputElement>("input"), find };
}
const send = (target: EventTarget, type: string, x: number, y = 50, init: PointerEventInit = {}) => {
  const left = host!.querySelector("[data-scrub-plot]")!.getBoundingClientRect();
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: left.left + x,
    clientY: left.top + y,
    pointerId: 1,
    isPrimary: true,
    buttons: 1,
    pointerType: "touch",
    ...init,
  });
  target.dispatchEvent(event);
  return event;
};
const at = (element: Element) => {
  const { left, top } = element.getBoundingClientRect();
  const box = host!.querySelector("[data-scrub-plot]")!.getBoundingClientRect();
  return [Math.round(left - box.left), Math.round(top - box.top)];
};

it("goes on with the finger that is left of two, and ends when the system takes that one", () => {
  const { plot, seen, chart, root } = mount();
  send(plot, "pointerdown", 60);
  send(plot, "pointerdown", 210, 50, { pointerId: 2, isPrimary: false });
  expect(chart.reading).toEqual({ index: 7, from: 2 });
  // A third one counts for nothing.
  send(plot, "pointerdown", 270, 50, { pointerId: 3, isPrimary: false });
  send(window, "pointermove", 270, 50, { pointerId: 3, isPrimary: false });
  expect(chart.reading).toEqual({ index: 7, from: 2 });
  send(window, "pointerup", 60);
  expect(chart.reading).toEqual({ index: 7 });
  send(window, "pointermove", 240, 50, { pointerId: 2, isPrimary: false });
  expect(chart.reading).toEqual({ index: 8 });
  send(window, "pointercancel", 240, 50, { pointerId: 2, isPrimary: false });
  expect(chart.reading).toBeNull();
  expect(root.hasAttribute("data-reading")).toBe(false);
  expect(seen.at(-1)).toBeNull();
  // The next press starts from nothing.
  send(plot, "pointerdown", 90);
  send(window, "pointermove", 120);
  expect(chart.reading).toEqual({ index: 4 });
  send(window, "pointerup", 120);
});

it("knows Home, End and the page keys, and leaves an Escape alone that ends nothing", () => {
  const { chart, input } = mount();
  const press = (key: string, value: number, shiftKey = false) => {
    const event = new KeyboardEvent("keydown", { key, shiftKey, bubbles: true, cancelable: true });
    chart.key(event);
    if (key !== "Escape") {
      input.value = String(value);
      chart.input();
    }
    return event.defaultPrevented;
  };
  expect(press("Escape", 0)).toBe(false);
  press("Home", 0);
  expect(chart.reading).toEqual({ index: 0 });
  press("PageUp", 3, true);
  expect(chart.reading).toEqual({ index: 3, from: 0 });
  press("End", 10, true);
  expect(chart.reading).toEqual({ index: 10, from: 0 });
  press("ArrowLeft", 9);
  expect(chart.reading).toEqual({ index: 9 });
  press("PageDown", 6, true);
  expect(chart.reading).toEqual({ index: 9, from: 6 });
  expect([input.value, input.getAttribute("aria-valuetext")]).toEqual(["6", "6 to 9"]);
  expect(press("Escape", 0)).toBe(true);
  expect([chart.reading, input.value]).toEqual([null, "10"]);
});

it("measures the box once per reading, and again when the page has moved", () => {
  const { plot, chart } = mount();
  let reads = 0;
  const measure = plot.getBoundingClientRect.bind(plot);
  plot.getBoundingClientRect = () => (reads++, measure());
  send(plot, "pointerdown", 60);
  for (const x of [90, 120, 150, 180]) send(window, "pointermove", x);
  // The helper that sends the events measures too, once per event.
  expect(reads - 5).toBe(1);
  host!.style.marginLeft = "60px";
  window.dispatchEvent(new Event("scroll"));
  send(window, "pointermove", 210);
  expect(chart.reading).toEqual({ index: 7 });
  expect(reads - 6).toBe(2);
  send(window, "pointerup", 210);
});
