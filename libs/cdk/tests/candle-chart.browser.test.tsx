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
<input type="range" min="0"></div></div>`;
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
});
