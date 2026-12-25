// `@rivetjs/cdk/price-ticker` in Chromium: many prices between two frames are one write, rows overtake, nothing is written unseen.
import { afterEach, describe, expect, it } from "vitest";
import { attachPriceTicker, priceLine, sortPrices, type PriceTickerOptions, type TickerPrice } from "../price-ticker/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  host?.remove();
});
const ITEMS: TickerPrice[] = [
  { id: "fern", name: "Fern", price: 48.12, open: 47.27 },
  { id: "kilo", name: "Kilo", price: 212.85, open: 212 },
  { id: "moss", name: "Alder Moss", price: 16.03, open: 16.37 },
];

function mount(options: Partial<PriceTickerOptions> = {}) {
  host = document.createElement("div");
  host.style.cssText = "position:absolute;left:0;top:0";
  host.innerHTML = `<div data-price-ticker style="position:relative;width:360px;height:240px;--price-ticker-up:rgb(0, 160, 0);--price-ticker-down:rgb(200, 0, 0)">${ITEMS.map(
    ({
      id,
      price,
    }) => `<div data-price-row="${id}" style="position:absolute;inset:0 0 auto;height:80px"><span data-price-line><svg><path></path></svg><i data-price-dot></i></span>
<b data-price-value style="display:inline-block;font-variant-numeric:tabular-nums">${price.toFixed(2)}</b><i data-price-change></i></div>`,
  ).join("")}</div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-price-ticker]")!;
  const state: Partial<PriceTickerOptions> = { items: ITEMS, sort: "move", isPaused: false };
  const orders: string[] = [];
  const ticker = attachPriceTicker(root, {
    get items() {
      return state.items!;
    },
    get sort() {
      return state.sort;
    },
    get isPaused() {
      return state.isPaused;
    },
    every: 0,
    history: () => [1, 2, 3],
    format: (price) => price.toFixed(2),
    formatChange: (share) => `${(share * 100).toFixed(1)}%`,
    onOrder: (ids) => orders.push(ids.join()),
    ...options,
  });
  detach = () => ticker.destroy();
  const row = (id: string) => root.querySelector<HTMLElement>(`[data-price-row="${id}"]`)!;
  const top = (id: string) => row(id).getBoundingClientRect().top - root.getBoundingClientRect().top;
  const set = (id: string, price: number) => {
    state.items = state.items!.map((item) => (item.id === id ? { ...item, price } : item));
    ticker.refresh();
  };
  const text = (id: string) => row(id).querySelector("b")!.firstChild!.textContent;
  return { root, ticker, state, orders, row, top, set, text };
}

describe("price ticker", () => {
  it("sorts by name or by move, and a small lead moves nobody", () => {
    expect(sortPrices(ITEMS, "name")).toEqual(["moss", "fern", "kilo"]);
    expect(sortPrices(ITEMS, "move")).toEqual(["fern", "kilo", "moss"]);
    const near = [
      { id: "a", name: "A", price: 100, open: 100 },
      { id: "b", name: "B", price: 100.01, open: 100 },
    ];
    expect(sortPrices(near, "move", ["a", "b"])).toEqual(["a", "b"]);
    near[1]!.price = 100.1;
    expect(sortPrices(near, "move", ["a", "b"])).toEqual(["b", "a"]);
  });

  it("draws the last 24 prices, the newest one at the end", () => {
    const { path, y } = priceLine(Array.from({ length: 40 }, (_, i) => i));
    expect(path.match(/[ML]/g)).toHaveLength(24);
    expect(path.endsWith("90 5.0")).toBe(true);
    expect(y).toBe(5);
  });

  it("writes many prices between two frames once, lights up the digits that changed and says the direction", async () => {
    const { set, row, text } = mount();
    const written: string[] = [];
    const watch = new MutationObserver((records) => written.push(...records.map((record) => (record.target as Text).data)));
    watch.observe(row("fern").querySelector("b")!.firstChild!, { characterData: true });
    for (let i = 1; i < 20; i++) set("fern", 48.12 + i / 100);
    expect(text("fern")).toBe("48.12");
    await sleep(60);
    expect(written).toEqual(["48.31"]);
    expect(row("fern").dataset.direction).toBe("up");
    const lit = [...row("fern").querySelectorAll<HTMLElement>("[data-text-stage] > span")].map((column) => getComputedStyle(column).color === "rgb(0, 160, 0)");
    expect(lit).toEqual([false, false, false, true, true]);
    set("fern", 46);
    await sleep(60);
    expect(row("fern").dataset.direction).toBe("down");
    await sleep(2200);
    expect(row("fern").querySelector("b")!.innerHTML).toBe("46.00");
    watch.disconnect();
  });

  it("lets a row overtake the others and tells the order when all have arrived", async () => {
    const { set, top, orders, ticker } = mount();
    expect([top("fern"), top("kilo"), top("moss")]).toEqual([0, 80, 160]);
    set("moss", 18);
    await sleep(120);
    expect(top("moss")).toBeGreaterThan(5);
    expect(top("moss")).toBeLessThan(155);
    expect(orders).toEqual([]);
    await sleep(1400);
    expect([top("moss"), top("fern"), top("kilo")]).toEqual([0, 80, 160]);
    expect(orders).toEqual(["moss,fern,kilo"]);
    expect(ticker.order).toEqual(["moss", "fern", "kilo"]);
  });

  it("goes on from the same place when the list makes its rows anew", async () => {
    const { root, set, top, orders, text, row } = mount();
    const renew = () => {
      for (const id of ["fern", "kilo", "moss"]) {
        const old = row(id);
        const copy = old.cloneNode(true) as HTMLElement;
        old.replaceWith(copy);
      }
    };
    renew();
    set("moss", 18);
    await sleep(120);
    expect(top("moss")).toBeGreaterThan(5);
    expect(top("moss")).toBeLessThan(155);
    const halfway = top("moss");
    renew();
    set("moss", 18.5);
    await sleep(20);
    expect(Math.abs(top("moss") - halfway)).toBeLessThan(40);
    await sleep(1600);
    expect([top("moss"), top("fern"), top("kilo")]).toEqual([0, 80, 160]);
    expect(text("moss")).toBe("18.50");
    expect(orders).toEqual(["moss,fern,kilo"]);
    expect(root.querySelectorAll("[data-price-row]").length).toBe(3);
  });

  it("does not move rows away from under a mouse", async () => {
    const { root, set, ticker, text } = mount();
    root.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
    set("moss", 18);
    await sleep(60);
    expect(text("moss")).toBe("18.00");
    expect(ticker.order).toEqual(["fern", "kilo", "moss"]);
    root.dispatchEvent(new PointerEvent("pointerleave", { pointerType: "mouse" }));
    await sleep(60);
    expect(ticker.order).toEqual(["moss", "fern", "kilo"]);
  });

  it("writes nothing while it is paused or off screen; then the newest price is there", async () => {
    const { set, state, ticker, text, row } = mount();
    state.isPaused = true;
    for (let i = 0; i < 8; i++) {
      set("kilo", 220 + i);
      await sleep(50);
    }
    expect(text("kilo")).toBe("212.85");
    state.isPaused = false;
    ticker.refresh();
    await sleep(40);
    expect(text("kilo")).toBe("227.00");
    expect(row("kilo").querySelector("[data-text-stage]")).toBeNull();
    host!.style.top = "5000px";
    await sleep(80);
    set("kilo", 230);
    await sleep(80);
    expect(text("kilo")).toBe("227.00");
    host!.style.top = "0";
    await sleep(120);
    expect(text("kilo")).toBe("230.00");
  });
});
