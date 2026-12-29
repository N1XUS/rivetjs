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
    const lit = [...row("fern").querySelectorAll<HTMLElement>("[data-price-value] [data-text-stage] > span")].map(
      (column) => getComputedStyle(column).color === "rgb(0, 160, 0)",
    );
    expect(lit).toEqual([false, false, false, true, true]);
    set("fern", 46);
    await sleep(60);
    expect(row("fern").dataset.direction).toBe("down");
    await sleep(2200);
    expect(row("fern").querySelector("b")!.innerHTML).toBe("46.00");
    watch.disconnect();
  });

  it("bends the line into a new price and rolls the percentage: no picture jumps, also halfway", async () => {
    const { set, row } = mount({ sort: "given", history: () => [16.4, 16.3, 16.35, 16.1] });
    const line = row("moss").querySelector("path")!;
    const dot = row("moss").querySelector<HTMLElement>("[data-price-dot]")!;
    // The server draws the first line.
    const first = priceLine([16.4, 16.3, 16.35, 16.1, 16.03]);
    line.setAttribute("d", first.path);
    dot.style.transform = `translateY(${first.y}px)`;
    // Where the line is at the place of the third price, and at the dot.
    const seen = (): number[] => {
      const points = [...line.getAttribute("d")!.matchAll(/[ML]([\d.-]+) ([\d.-]+)/g)].map(([, x, y]) => [Number(x), Number(y)] as const);
      const at = (x: number): number => {
        const i = Math.max(
          1,
          points.findIndex((point) => point[0] >= x),
        );
        const [a, b] = [points[i - 1]!, points[i] ?? points[i - 1]!];
        return a[1] + (b[1] - a[1]) * (b[0] === a[0] ? 0 : (x - a[0]) / (b[0] - a[0]));
      };
      return [at(82), Number(/\(([\d.-]+)px/.exec(dot.style.transform)![1])];
    };
    const pictures = [seen()];
    const watch = async (ms: number) => {
      for (const end = performance.now() + ms; performance.now() < end; pictures.push(seen())) await new Promise(requestAnimationFrame);
    };
    set("moss", 17.2);
    await watch(120);
    expect(row("moss").querySelector("[data-price-change] [data-text-stage]")).not.toBeNull();
    set("moss", 15);
    await watch(500);
    const steps = pictures.slice(1).map((picture, i) => Math.max(...picture.map((y, j) => Math.abs(y - pictures[i]![j]!))));
    expect(Math.max(...steps)).toBeLessThan(16);
    expect(pictures.length).toBeGreaterThan(12);
    expect(line.getAttribute("d")).toBe(priceLine([16.4, 16.3, 16.35, 16.1, 16.03, 17.2, 15]).path);
    await sleep(1500);
    expect(row("moss").querySelector("[data-price-change]")!.innerHTML).toBe("-8.4%");
  });

  it("lets a row overtake the others and tells the order when all have arrived", async () => {
    const { set, top, orders, ticker } = mount();
    expect([top("fern"), top("kilo"), top("moss")]).toEqual([0, 80, 160]);
    set("moss", 18);
    // First the number is seen, then the row leaves.
    await sleep(100);
    expect(top("moss")).toBe(160);
    await sleep(220);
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
    await sleep(320);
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

  it("goes on in a row without a line, a price or a change, and says which rows got a price", async () => {
    const told: string[][] = [];
    const { row, set, text, ticker, state } = mount({ sort: "given", onPrices: (ids) => told.push([...ids]) });
    expect(told).toEqual([["fern", "kilo", "moss"]]);
    ticker.refresh();
    await sleep(60);
    expect(told.length).toBe(1);
    row("fern").replaceChildren();
    row("kilo").querySelector("[data-price-line]")!.remove();
    set("fern", 40);
    set("kilo", 213.85);
    await sleep(60);
    expect(told).toEqual([
      ["fern", "kilo", "moss"],
      ["fern", "kilo"],
    ]);
    expect(row("fern").dataset.direction).toBe("down");
    await sleep(700);
    expect(text("kilo")).toBe("213.85");
    state.isPaused = true;
    set("kilo", 214);
    await sleep(60);
    expect(told.length).toBe(2);
  });

  it("fills a price and a line that come later or are drawn anew", async () => {
    const { row, set, ticker } = mount({ sort: "given" });
    row("fern").innerHTML = `<b data-price-value></b><i data-price-change></i><span data-price-line><svg><path></path></svg><i data-price-dot></i></span>`;
    ticker.refresh();
    await sleep(60);
    expect(row("fern").querySelector("b")!.textContent).toBe("48.12");
    expect(row("fern").querySelector("[data-price-change]")!.textContent).toBe("1.8%");
    expect(row("fern").querySelector("path")!.getAttribute("d")).toContain("L");
    set("fern", 50);
    // Its digits turn and stay lit for a second.
    await expect.poll(() => row("fern").querySelector("b")!.textContent, { timeout: 4000 }).toBe("50.00");
  });

  it("holds the places for a finger and for the mouse that clicked, and lets go when the finger is up", async () => {
    const { root, set, ticker } = mount();
    const point = (type: string, pointerType: string) => root.dispatchEvent(new PointerEvent(type, { pointerType }));
    const first = ["fern", "kilo", "moss"];
    // A finger that only enters does not hold.
    point("pointerenter", "touch");
    point("pointerdown", "touch");
    set("moss", 18);
    await sleep(260);
    expect(ticker.order).toEqual(first);
    point("pointerup", "touch");
    await sleep(60);
    expect(ticker.order).toEqual(["moss", "fern", "kilo"]);
    point("pointerdown", "mouse");
    point("pointerup", "mouse");
    set("moss", 16);
    await sleep(260);
    expect(ticker.order).toEqual(["moss", "fern", "kilo"]);
    point("pointercancel", "mouse");
    await sleep(60);
    expect(ticker.order).toEqual(first);
  });

  it("keeps rows where they are when a mouse comes while they wait to leave", async () => {
    const { root, set, ticker, top } = mount();
    set("moss", 18);
    await sleep(80);
    root.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
    await sleep(260);
    expect(ticker.order).toEqual(["fern", "kilo", "moss"]);
    expect(top("moss")).toBe(160);
    root.dispatchEvent(new PointerEvent("pointerleave", { pointerType: "mouse" }));
    await sleep(60);
    expect(ticker.order).toEqual(["moss", "fern", "kilo"]);
  });

  it("closes the gap of an item that goes away on its way, and takes another one at once", async () => {
    const { root, state, set, top, ticker, orders, text } = mount();
    set("moss", 18);
    await sleep(300);
    expect(top("moss")).toBeGreaterThan(5);
    state.items = state.items!.filter(({ id }) => id !== "moss");
    root.querySelector("[data-price-row=moss]")!.remove();
    ticker.refresh();
    await sleep(1500);
    expect(ticker.order).toEqual(["fern", "kilo"]);
    expect([top("fern"), top("kilo")]).toEqual([0, 80]);
    const late = root.querySelector("[data-price-row=kilo]")!.cloneNode(true) as HTMLElement;
    late.dataset.priceRow = "reed";
    late.style.transform = "";
    root.append(late);
    state.items = [...state.items!, { id: "reed", name: "Reed", price: 12, open: 10 }];
    ticker.refresh();
    await sleep(40);
    expect(text("reed")).toBe("12.00");
    expect(late.dataset.direction).toBe("up");
    expect(top("reed")).toBe(0);
    await sleep(1500);
    expect(orders.at(-1)).toBe("reed,fern,kilo");
  });

  it("moves only the last point between two points of the line, and tells nothing after it was destroyed", async () => {
    const { row, set, ticker, orders } = mount({ every: 5000 });
    const points = () => [...row("moss").querySelector("path")!.getAttribute("d")!.matchAll(/[ML]/g)].length;
    const before = [1, 2, 3, 16.03];
    set("moss", 17);
    set("moss", 18);
    await sleep(420);
    expect(points()).toBe(before.length);
    expect(row("moss").querySelector("path")!.getAttribute("d")).toBe(priceLine([1, 2, 3, 18]).path);
    // Its row is on the way up now.
    ticker.destroy();
    const drawn = row("moss").querySelector("path")!.getAttribute("d");
    set("moss", 20);
    await sleep(1200);
    expect(orders).toEqual([]);
    expect(row("moss").querySelector("path")!.getAttribute("d")).toBe(drawn);
  });
});
