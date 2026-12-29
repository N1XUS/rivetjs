// `@rivetjs/cdk/candle-chart`: grouping, and in Chromium panning, pinching, reading, live prices. Nothing is drawn while nobody can see it.
import { afterEach, describe, expect, it, vi } from "vitest";
import { attachCandleChart, groupCandles, phaseOf, stillCandles, timeStep, type Candle, type CandleChartOptions } from "../candle-chart/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const MINUTE = 6e4;
const START = Date.UTC(2026, 11, 24, 9, 3);
const make = (count: number): Candle[] =>
  Array.from({ length: count }, (_, i) => {
    const open = 100 + Math.sin(i / 9) * 3;
    const close = 100 + Math.sin((i + 1) / 9) * 3;
    return { time: START + i * MINUTE, open, close, high: Math.max(open, close) + 0.2, low: Math.min(open, close) - 0.2, volume: 10 + (i % 7) };
  });
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  host?.remove();
  vi.restoreAllMocks();
});
let pointer = 1;
const send = (target: EventTarget, type: string, x: number, y = 100, pointerType = "touch", id = pointer, isPrimary = true) => {
  const box = host!.querySelector("[data-candle-plot]")!.getBoundingClientRect();
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX: box.left + x,
      clientY: box.top + y,
      pointerId: id,
      isPrimary,
      pointerType,
      button: 0,
      buttons: 1,
    }),
  );
};

function mount(options: Partial<CandleChartOptions> = {}, top = 0) {
  host = document.createElement("div");
  host.style.cssText = `position:absolute;left:0;top:${top}px`;
  host.innerHTML = `<div data-candle-chart><b data-candle-price style="display:inline-block">x</b><i data-candle-note></i>
<div data-candle-plot style="position:relative;width:364px;height:300px"><canvas data-candle-canvas style="position:absolute;inset:0;width:100%;height:100%"></canvas>
${["ink", "muted", "line", "up", "down", "accent", "surface"].map((name) => `<i data-candle-color="${name}" style="color:${name === "up" ? "rgb(0,160,0)" : name === "down" ? "rgb(200,0,0)" : "gray"}"></i>`).join("")}
<input data-candle-input type="range" min="0"></div></div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-candle-chart]")!;
  const state: Partial<CandleChartOptions> = { data: make(600), size: 1 };
  const read: (number | null)[] = [];
  const chart = attachCandleChart(root, {
    get data() {
      return state.data!;
    },
    get last() {
      return state.last;
    },
    get size() {
      return state.size;
    },
    format: (price) => price.toFixed(2),
    formatAxis: (price) => String(price),
    formatTime: (time) => new Date(time).toISOString().slice(11, 16),
    note: (candle) => (candle ? `at ${candle.close.toFixed(2)}` : "Coffee"),
    describe: (candle) => `${candle.time} ${candle.close.toFixed(2)}`,
    onRead: (candle) => read.push(candle && (candle.time - START) / MINUTE),
    isSilent: true,
    ...options,
  });
  detach = () => chart.destroy();
  const find = <E extends HTMLElement>(selector: string) => root.querySelector<E>(selector)!;
  /** The base candles on screen, by minute. */
  const range = () => {
    const all = chart.visible();
    return [(all[0]!.time - START) / MINUTE, (all.at(-1)!.time - START) / MINUTE] as const;
  };
  return { root, chart, state, read, range, plot: find("[data-candle-plot]"), input: find<HTMLInputElement>("input"), find };
}

describe("candles", () => {
  it("join at round times, and only the last group is worked out again", () => {
    const base = make(20);
    const phase = phaseOf(base[0]!.time, MINUTE, 5);
    expect(phase).toBe(3);
    const groups = groupCandles(base, 5, phase);
    // 9:03 and 9:04, then 9:05 …
    expect(groups.map((group) => new Date(group.time).getUTCMinutes())).toEqual([3, 5, 10, 15, 20]);
    expect(groups[1]!.open).toBe(base[2]!.open);
    expect(groups[1]!.close).toBe(base[6]!.close);
    expect(groups[1]!.high).toBe(Math.max(...base.slice(2, 7).map((candle) => candle.high)));
    expect(groups[1]!.volume).toBe(base.slice(2, 7).reduce((sum, candle) => sum + candle.volume!, 0));
    const kept = groups[1];
    base.push({ ...base[19]!, time: START + 20 * MINUTE, high: 500 });
    groupCandles(base, 5, phase, groups);
    expect(groups[1]).toBe(kept);
    expect(groups.at(-1)!.high).toBe(500);
  });

  it("have a first picture without a browser", () => {
    const still = stillCandles(make(300), { step: MINUTE, height: 300 });
    expect(still.up.startsWith("M-")).toBe(true);
    expect(still.prices.length).toBeGreaterThan(3);
    expect(still.times.every(({ time }) => time % timeStep(MINUTE, 9) === 0)).toBe(true);
    expect(stillCandles([], { step: MINUTE, height: 300 }).up).toBe("");
  });
});

describe("candle chart", () => {
  it("draws, then sleeps", async () => {
    const { root, find } = mount();
    await sleep(700);
    expect(root.hasAttribute("data-drawn")).toBe(true);
    const canvas = find<HTMLCanvasElement>("canvas");
    const { data } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
    let red = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i]! > 180 && data[i + 1]! < 40 && data[i + 3]! > 200) red++;
    expect(red).toBeGreaterThan(200);
    const drawn = vi.spyOn(CanvasRenderingContext2D.prototype, "clearRect");
    await sleep(200);
    expect(drawn).not.toHaveBeenCalled();
  });

  it("pans sideways, is thrown, stops at the end, and leaves up and down to the page", async () => {
    const { plot, range, root, chart } = mount();
    await sleep(100);
    const [, end] = range();
    expect(end).toBe(599);
    send(plot, "pointerdown", 100);
    send(window, "pointermove", 102, 140);
    send(window, "pointermove", 200, 180);
    expect(range()[1]).toBe(end);
    send(window, "pointerup", 200, 180);
    send(plot, "pointerdown", 100);
    send(window, "pointermove", 106);
    send(window, "pointermove", 160);
    await sleep(16);
    send(window, "pointermove", 286);
    const [, held] = range();
    // 180 pixels are 20 candles; two of them are the free place at the end.
    expect(held).toBe(end - 18 + 1);
    send(window, "pointerup", 286);
    await sleep(200);
    expect(range()[1]).toBeLessThan(held);
    await sleep(1500);
    expect(root.hasAttribute("data-away")).toBe(true);
    chart.now();
    await sleep(1200);
    expect(range()[1]).toBe(end);
    expect(root.hasAttribute("data-away")).toBe(false);
  });

  it("offers the way back as soon as the newest candle is out of sight", async () => {
    const { plot, root } = mount();
    await sleep(100);
    send(plot, "pointerdown", 100);
    send(window, "pointermove", 106);
    for (const x of [140, 180, 200]) send(window, "pointermove", x);
    await sleep(250);
    send(window, "pointerup", 200);
    await sleep(100);
    expect(root.hasAttribute("data-away")).toBe(true);
  });

  it("points after a rest, zooms with two fingers", async () => {
    const { plot, read, find, range } = mount();
    await sleep(100);
    send(plot, "pointerdown", 150);
    await sleep(320);
    expect(read.at(-1)).toBeTypeOf("number");
    const first = read.at(-1)!;
    send(window, "pointermove", 159, 60);
    await sleep(40);
    expect(read.at(-1)).toBe(first + 1);
    expect(find("[data-candle-note]").textContent).toMatch(/^at /);
    send(window, "pointerup", 159, 60);
    await sleep(40);
    expect(read.at(-1)).toBeNull();
    expect(find("[data-candle-note]").textContent).toBe("Coffee");
    const [from, to] = range();
    send(plot, "pointerdown", 100);
    send(plot, "pointerdown", 200, 100, "touch", 2, false);
    send(window, "pointermove", 50);
    send(window, "pointermove", 250, 100, "touch", 2, false);
    const [nearFrom, nearTo] = range();
    expect(nearTo - nearFrom).toBeLessThan((to - from) * 0.6);
    send(window, "pointerup", 50);
    send(window, "pointerup", 250, 100, "touch", 2, false);
  });

  it("is read with the keys of a range input", async () => {
    const { input, chart, read } = mount();
    input.addEventListener("keydown", (event) => chart.key(event));
    await sleep(60);
    expect(input.max).toBe("599");
    expect(input.getAttribute("aria-valuetext")).toContain(String(START + 599 * MINUTE));
    input.value = "300";
    chart.input();
    await sleep(60);
    expect(read.at(-1)).toBe(300);
    expect(input.getAttribute("aria-valuetext")).toContain(String(START + 300 * MINUTE));
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await sleep(60);
    expect(read.at(-1)).toBeNull();
  });

  it("joins neighbours, and comes apart again from halfway", async () => {
    const { chart, state, range } = mount();
    await sleep(60);
    const [from] = range();
    state.size = 5;
    chart.refresh();
    await sleep(200);
    state.size = 1;
    chart.refresh();
    await sleep(1800);
    expect(range()[0]).toBe(from);
    state.size = 5;
    chart.refresh();
    await sleep(1800);
    expect(range()[0]).toBeLessThan(from - 100);
    expect(chart.visible().every((candle, i) => i === 0 || new Date(candle.time).getUTCMinutes() % 5 === 0)).toBe(true);
  });

  it("follows live prices once per frame, and not at all off screen", async () => {
    const { chart, state, find } = mount();
    await sleep(300);
    const drawn = vi.spyOn(CanvasRenderingContext2D.prototype, "clearRect");
    const end = make(600)[599]!;
    for (let i = 0; i < 50; i++) {
      state.last = { ...end, close: 90 + i / 10 };
      chart.refresh();
    }
    expect(drawn).not.toHaveBeenCalled();
    await sleep(100);
    expect(find("[data-candle-price]").firstChild!.textContent).toBe("94.90");
    state.last = { time: START + 600 * MINUTE, open: 95, high: 96, low: 94, close: 95.5 };
    chart.refresh();
    await sleep(900);
    expect(chart.visible().at(-1)!.close).toBe(95.5);
    host!.style.top = "6000px";
    await sleep(120);
    drawn.mockClear();
    for (let i = 0; i < 10; i++) {
      state.last = { ...state.last!, close: 100 + i };
      chart.refresh();
      await sleep(20);
    }
    expect(drawn).not.toHaveBeenCalled();
    host!.style.top = "0";
    await sleep(500);
    expect(drawn).toHaveBeenCalled();
    expect(find("[data-candle-price]").firstChild!.textContent).toBe("109.00");
  });

  it("keeps marks at their price and their time, and out of sight they are hidden", async () => {
    const { plot, chart, state, range } = mount();
    const mark = (name: string, price?: number, minute?: number) => {
      const element = document.createElement("i");
      element.style.cssText = "position:absolute;left:0;top:0;width:10px;height:10px";
      element.dataset.candleMark = name;
      if (price !== undefined) element.dataset.price = String(price);
      if (minute !== undefined) element.dataset.time = String(START + minute * MINUTE);
      plot.append(element);
      const at = () => {
        const [own, box] = [element.getBoundingClientRect(), plot.getBoundingClientRect()];
        return [own.left - box.left, own.top - box.top] as const;
      };
      return { element, at };
    };
    await sleep(500);
    const both = mark("both", 100, 590);
    const price = mark("price", 101);
    const time = mark("time", undefined, 580);
    const far = mark("far", 400);
    chart.refresh();
    await sleep(60);
    // A candle is 9 px wide, the free place at the end 18 px; the marks are ten candles apart.
    expect(both.at()[0] - time.at()[0]).toBeCloseTo(90, 0);
    expect(price.at()[0]).toBe(0);
    expect(time.at()[1]).toBe(0);
    expect(price.at()[1]).toBeLessThan(both.at()[1]);
    expect([both, price, time, far].map(({ element }) => element.hidden)).toEqual([false, false, false, true]);
    const [x] = both.at();
    send(plot, "pointerdown", 100);
    send(window, "pointermove", 106);
    send(window, "pointermove", 142);
    await sleep(40);
    expect(both.at()[0] - x).toBeCloseTo(36, 0);
    await sleep(100);
    send(window, "pointerup", 142);
    state.size = 5;
    chart.refresh();
    await sleep(1800);
    expect(both.element.hidden).toBe(false);
    for (let i = 0; i < 6; i++) {
      send(plot, "pointerdown", 20);
      send(window, "pointermove", 30);
      send(window, "pointermove", 290);
      await sleep(100);
      send(window, "pointerup", 290);
    }
    await sleep(60);
    expect(range()[1]).toBeLessThan(580);
    expect([both, time].map(({ element }) => element.hidden)).toEqual([true, true]);
  });

  it("leaves a button in the plot its press", async () => {
    const { plot, range } = mount();
    await sleep(60);
    const button = document.createElement("button");
    plot.append(button);
    const [, end] = range();
    send(button, "pointerdown", 100);
    send(window, "pointermove", 106);
    send(window, "pointermove", 286);
    await sleep(40);
    expect(range()[1]).toBe(end);
    send(window, "pointerup", 286);
  });

  it("writes into a price and a note that come later, and says when the newest candle is away", async () => {
    const away: boolean[] = [];
    const { root, plot, chart, state, find } = mount({ onAway: (isAway) => away.push(isAway) });
    find("[data-candle-price]").remove();
    find("[data-candle-note]").remove();
    await sleep(100);
    root.insertAdjacentHTML("afterbegin", "<b data-candle-price style='display:inline-block'></b><i data-candle-note></i>");
    state.last = { ...make(600)[599]!, close: 97 };
    chart.refresh();
    await sleep(100);
    expect(find("[data-candle-price]").firstChild!.textContent).toBe("97.00");
    expect(find("[data-candle-note]").textContent).toBe("Coffee");
    send(plot, "pointerdown", 100);
    send(window, "pointermove", 106);
    send(window, "pointermove", 220);
    await sleep(150);
    send(window, "pointerup", 220);
    await sleep(60);
    chart.now();
    await sleep(900);
    expect(away).toEqual([true, false]);
  });

  it("zooms with plus and minus, and a wheel pans sideways or zooms about the pointer", async () => {
    const { chart, plot, input, range } = mount();
    input.addEventListener("keydown", (event) => chart.key(event));
    await sleep(60);
    const count = () => range()[1] - range()[0];
    const press = (key: string, init: KeyboardEventInit = {}) => {
      const event = new KeyboardEvent("keydown", { key, cancelable: true, ...init });
      input.dispatchEvent(event);
      return event.defaultPrevented;
    };
    const first = count();
    expect([press("+"), press("=")]).toEqual([true, true]);
    await sleep(1200);
    expect(count()).toBeLessThan(first * 0.55);
    expect([press("-"), press("_")]).toEqual([true, true]);
    await sleep(1200);
    expect(count()).toBe(first);
    expect([press("+", { ctrlKey: true }), press("-", { metaKey: true }), press("Escape"), press("ArrowLeft")]).toEqual([false, false, false, false]);
    const turn = (init: WheelEventInit) => {
      const { left, top } = plot.getBoundingClientRect();
      const event = new WheelEvent("wheel", { bubbles: true, cancelable: true, clientX: left + 150, clientY: top + 100, ...init });
      plot.dispatchEvent(event);
      return event.defaultPrevented;
    };
    const [from, to] = range();
    expect(turn({ deltaY: 90 })).toBe(false);
    expect(turn({ deltaX: -90, deltaY: 20 })).toBe(true);
    // The free place at the end is two candles wide, and the line between two of them counts for both.
    expect([from - range()[0], to - range()[1]]).toEqual([10, 7]);
    const middle = () => (range()[0] + (150 / 300) * count()) | 0;
    const under = middle();
    expect(turn({ ctrlKey: true, deltaY: -40 })).toBe(true);
    expect(count()).toBeLessThan(first * 0.75);
    expect(Math.abs(middle() - under)).toBeLessThan(3);
  });

  it("pans on with one of two fingers, and forgets a finger that never came up", async () => {
    const { plot, range } = mount();
    await sleep(60);
    send(plot, "pointerdown", 100);
    send(plot, "pointerdown", 200, 100, "touch", 2, false);
    send(window, "pointerup", 100);
    const [, end] = range();
    send(window, "pointermove", 290, 100, "touch", 2, false);
    expect(range()[1]).toBeLessThan(end - 6);
    // The end of finger 2 is lost; the next first finger starts anew.
    const [, before] = range();
    send(plot, "pointerdown", 100, 100, "touch", 3);
    send(window, "pointermove", 280, 100, "touch", 2, false);
    expect(range()[1]).toBe(before);
    send(window, "pointermove", 106, 100, "touch", 3);
    send(window, "pointermove", 151, 100, "touch", 3);
    expect(range()[1]).toBe(before - 5);
    send(window, "pointercancel", 151, 100, "touch", 3);
    await sleep(100);
    expect(range()[1]).toBe(before - 5);
  });

  it("comes back when other data is shorter, and leaves a finger alone that pans while a price comes", async () => {
    const { root, plot, chart, state, range } = mount();
    await sleep(60);
    send(plot, "pointerdown", 100);
    send(window, "pointermove", 106);
    send(window, "pointermove", 286);
    const held = range();
    state.last = { time: START + 600 * MINUTE, open: 95, high: 96, low: 94, close: 95.5 };
    chart.refresh();
    await sleep(120);
    expect(range()).toEqual(held);
    send(window, "pointerup", 286);
    await sleep(60);
    expect(root.hasAttribute("data-away")).toBe(true);
    state.last = undefined;
    state.data = make(200);
    chart.refresh();
    await sleep(60);
    expect(root.hasAttribute("data-away")).toBe(false);
    // As before: it stays at the old place until something moves it.
    chart.now();
    await sleep(1500);
    expect(range()[1]).toBe(199);
  });

  it("brings a candle that is read into sight, and is quiet after it was destroyed in the hand", async () => {
    const { chart, input, plot, range, read, find } = mount();
    await sleep(60);
    input.value = "100";
    chart.input();
    await sleep(40);
    expect(read.at(-1)).toBe(100);
    expect(range()[0]).toBeLessThanOrEqual(100);
    expect(range()[0]).toBeGreaterThan(92);
    input.value = "160";
    chart.input();
    await sleep(40);
    expect(read.at(-1)).toBe(160);
    expect(range()[1]).toBeGreaterThanOrEqual(160);
    chart.blur();
    await sleep(40);
    expect(read.at(-1)).toBeNull();
    const before = range();
    send(plot, "pointerdown", 150);
    chart.destroy();
    const drawn = vi.spyOn(CanvasRenderingContext2D.prototype, "clearRect");
    await sleep(320);
    send(window, "pointermove", 250);
    send(plot, "pointermove", 250, 100, "mouse");
    await sleep(60);
    expect(read.at(-1)).toBeNull();
    expect(range()).toEqual(before);
    expect(find("[data-candle-note]").textContent).toBe("Coffee");
    expect(drawn).not.toHaveBeenCalled();
  });
});
