// `@rivetjs/cdk/scrub-chart` in Chromium: nearest point, scroll or read, two fingers, mouse, keys, new data.
import { afterEach, describe, expect, it } from "vitest";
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

describe("scrub chart", () => {
  it("a sideways drag reads the nearest point, once per point, and lets go", () => {
    const { root, plot, seen, find, input } = mount();
    send(plot, "pointerdown", 100);
    expect(seen).toEqual([]);
    send(window, "pointermove", 116);
    expect(root.dataset.reading).toBe("point");
    expect(seen).toEqual([{ index: 4 }]);
    expect(at(find("[data-scrub-mark=to] [data-scrub-dot]"))).toEqual([120, 80]);
    send(window, "pointermove", 119);
    send(window, "pointermove", 146);
    expect(seen).toEqual([{ index: 4 }, { index: 5 }]);
    expect(input.getAttribute("aria-valuetext")).toBe("5");
    send(window, "pointerup", 146);
    expect(seen.at(-1)).toBe(null);
    expect(root.hasAttribute("data-reading")).toBe(false);
    expect(input.value).toBe("10");
    expect(find("[data-scrub-range]").textContent).toBe("");
    expect(find("[data-scrub-range] svg")).toBe(null);
  });

  it("up and down is left to the page; a finger that rests reads", async () => {
    const { plot, seen } = mount();
    send(plot, "pointerdown", 100);
    send(window, "pointermove", 102, 70);
    await sleep(200);
    send(window, "pointermove", 160, 75);
    expect(seen).toEqual([]);
    send(window, "pointercancel", 160);
    send(plot, "pointerdown", 100, 50, { pointerId: 2 });
    await sleep(200);
    expect(seen).toEqual([{ index: 3 }]);
    send(window, "pointercancel", 100, 50, { pointerId: 2 });
    expect(seen.at(-1)).toBe(null);
  });

  it("keeps the page still while it reads, not before it is known", () => {
    const { plot } = mount();
    const touch = (type: string, x: number, y: number) => {
      const box = plot.getBoundingClientRect();
      const event = new TouchEvent(type, {
        bubbles: true,
        cancelable: true,
        touches: [new Touch({ identifier: 1, target: plot, clientX: box.left + x, clientY: box.top + y })],
      });
      plot.dispatchEvent(event);
      return event.defaultPrevented;
    };
    send(plot, "pointerdown", 100);
    touch("touchstart", 100, 50);
    expect(touch("touchmove", 101, 60)).toBe(false);
    expect(touch("touchmove", 112, 52)).toBe(true);
    send(window, "pointermove", 112, 52);
    expect(touch("touchmove", 112, 90)).toBe(true);
  });

  it("two fingers compare, in any order; the part between them is on show", () => {
    const { root, plot, seen, find } = mount();
    const second = { pointerId: 2, isPrimary: false };
    send(plot, "pointerdown", 240);
    send(plot, "pointerdown", 60, 50, second);
    expect(seen).toEqual([{ index: 8, from: 2 }]);
    expect(root.dataset.reading).toBe("range");
    const range = find("[data-scrub-range]");
    expect(at(range)[0]! + 300).toBe(240);
    expect(at(range.firstElementChild!)[0]).toBe(60);
    expect(at(range.firstElementChild!.firstElementChild!)[0]).toBe(0);
    expect(range.querySelectorAll("svg").length).toBe(1);
    expect(at(find("[data-scrub-mark=from]"))[0]).toBe(60);
    send(window, "pointerup", 60, 50, second);
    expect(seen.at(-1)).toEqual({ index: 8 });
    send(window, "pointerup", 240);
    expect(seen.at(-1)).toBe(null);
  });

  it("a mouse reads by moving over it and compares by dragging", () => {
    const { plot, seen, input } = mount();
    const mouse = { pointerType: "mouse", buttons: 0 };
    send(plot, "pointermove", 91, 50, mouse);
    expect(seen).toEqual([{ index: 3 }]);
    send(plot, "pointerdown", 91, 50, { ...mouse, buttons: 1 });
    expect(document.activeElement).toBe(input);
    send(window, "pointermove", 180, 50, { ...mouse, buttons: 1 });
    expect(seen.at(-1)).toEqual({ index: 6, from: 3 });
    send(window, "pointerup", 180, 50, mouse);
    expect(seen.at(-1)).toEqual({ index: 6 });
    send(plot, "pointerleave", 400, 50, mouse);
    expect(seen.at(-1)).toBe(null);
  });

  it("keys: a step, Shift compares, Escape and leaving end it", () => {
    const { chart, input, seen } = mount();
    const step = (value: number, key: string, shiftKey = false) => {
      chart.key(new KeyboardEvent("keydown", { key, shiftKey, cancelable: true }));
      input.value = String(value);
      chart.input();
    };
    step(9, "ArrowLeft");
    expect(seen.at(-1)).toEqual({ index: 9 });
    step(8, "ArrowLeft", true);
    step(7, "ArrowLeft", true);
    expect(seen.at(-1)).toEqual({ index: 9, from: 7 });
    expect(input.value).toBe("7");
    expect(input.getAttribute("aria-valuetext")).toBe("7 to 9");
    step(8, "ArrowRight");
    expect(seen.at(-1)).toEqual({ index: 8 });
    chart.key(new KeyboardEvent("keydown", { key: "Escape", cancelable: true }));
    expect(seen.at(-1)).toBe(null);
    step(9, "ArrowLeft");
    chart.blur();
    expect(seen.at(-1)).toBe(null);
  });

  it("new data ends a reading; no data does nothing", () => {
    const { chart, settings, plot, input, seen } = mount();
    input.value = "3";
    chart.input();
    (settings as { points: unknown }).points = points.slice(0, 4);
    chart.refresh();
    expect(seen.at(-1)).toBe(null);
    expect(input.max).toBe("3");
    expect(input.value).toBe("3");
    (settings as { points: unknown }).points = [];
    chart.refresh();
    const count = seen.length;
    send(plot, "pointerdown", 100);
    send(window, "pointermove", 140);
    expect(seen.length).toBe(count);
  });

  it("reads with nothing but the plot, and takes marks that come later", () => {
    const { plot, seen, find } = mount({}, "[data-scrub-mark], [data-scrub-range], [data-scrub-input], [data-scrub-line]");
    send(plot, "pointerdown", 100);
    send(window, "pointermove", 116);
    expect(seen).toEqual([{ index: 4 }]);
    for (let i = 0; i < 2; i++) plot.insertAdjacentHTML("beforeend", `<div data-scrub-mark="to"><i data-scrub-dot></i></div>`);
    send(window, "pointermove", 146);
    expect([...plot.querySelectorAll("[data-scrub-dot]")].map(at)).toEqual([
      [150, 20],
      [150, 20],
    ]);
    send(window, "pointerup", 146);
    expect(seen.at(-1)).toBe(null);
    expect(find("[data-scrub-mark=from]")).toBe(null);
  });

  it("a button in the plot keeps its press", () => {
    const { root, plot, seen } = mount();
    plot.insertAdjacentHTML("beforeend", `<button style="position:absolute;left:90px;top:0;width:40px;height:40px"><b>!</b></button>`);
    const mouse = { pointerType: "mouse" };
    expect(send(plot.querySelector("b")!, "pointerdown", 100, 20, mouse).defaultPrevented).toBe(false);
    send(window, "pointermove", 180, 20, mouse);
    send(window, "pointerup", 180, 20, mouse);
    expect(seen).toEqual([]);
    expect(root.hasAttribute("data-reading")).toBe(false);
  });
});
