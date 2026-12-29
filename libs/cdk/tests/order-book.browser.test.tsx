// `@rivetjs/cdk/order-book`: what an order costs, and in Chromium levels that are eaten, slid over and pressed.
import { afterEach, describe, expect, it } from "vitest";
import { attachOrderBook, orderFor, orderOf, type BookLevel, type BookOrder, type OrderBookOptions } from "../order-book/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  host?.remove();
});
const ASKS: BookLevel[] = [
  { price: 101.24, amount: 40 },
  { price: 101.26, amount: 60 },
  { price: 101.28, amount: 100 },
  { price: 101.3, amount: 10 },
];
const BIDS: BookLevel[] = [
  { price: 101.2, amount: 30 },
  { price: 101.18, amount: 50 },
  { price: 101.16, amount: 20 },
];
const ROW = 20;
const MIDDLE = 40;

function mount(options: Partial<OrderBookOptions> = {}) {
  host = document.createElement("div");
  host.style.cssText = "position:absolute;left:0;top:0";
  const level = (side: string, { price, amount }: BookLevel) =>
    `<div data-book-level="${side} ${price}" data-side="${side}" style="position:absolute;inset:0 0 auto;height:${ROW}px"><i data-book-bar></i><span data-book-price>${price}</span><b data-book-amount style="display:inline-block">${amount}</b></div>`;
  host.innerHTML = `<div data-order-book><div data-book-ladder style="position:relative;width:300px;height:${ROW * 6 + MIDDLE}px">
${ASKS.slice(0, 3)
  .toReversed()
  .map((one) => level("ask", one))
  .join(
    "",
  )}<div style="position:absolute;top:60px"><b data-book-middle style="display:inline-block">101.22</b><span data-book-words></span></div>${BIDS.map((one) => level("bid", one)).join("")}
<input data-book-input type="range" min="-3" max="3" value="0"></div></div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-order-book]")!;
  const ladder = root.firstElementChild as HTMLElement;
  const state: Partial<OrderBookOptions> = { asks: ASKS, bids: BIDS };
  const over: (BookOrder | null)[] = [];
  const picks: BookOrder[] = [];
  const book = attachOrderBook(root, {
    get asks() {
      return state.asks!;
    },
    get bids() {
      return state.bids!;
    },
    get order() {
      return state.order;
    },
    get isPaused() {
      return state.isPaused;
    },
    levels: 3,
    row: ROW,
    middle: MIDDLE,
    format: (price) => price.toFixed(2),
    formatAmount: String,
    words: (order, gap) => (order ? `${order.side} ${order.amount} for ${order.cost.toFixed(0)}` : `Gap ${gap.toFixed(2)}`),
    onOrder: (order) => over.push(order),
    onPick: (order) => picks.push(order),
    isSilent: true,
    ...options,
  });
  detach = () => book.destroy();
  ladder.addEventListener("click", (event) => book.press(event));
  ladder.addEventListener("pointermove", (event) => book.hover(event));
  ladder.addEventListener("pointerleave", (event) => book.hover(event));
  const keys = () => [...ladder.querySelectorAll<HTMLElement>("[data-book-level]:not([aria-hidden])")].map((element) => element.dataset.bookLevel);
  const top = (key: string) => ladder.querySelector(`[data-book-level="${key}"]`)!.getBoundingClientRect().top;
  const reached = () => [...ladder.querySelectorAll<HTMLElement>("[data-reached]")].map((element) => element.dataset.bookLevel);
  const words = () => root.querySelector("[data-book-words]")!.textContent;
  const send = (target: EventTarget, type: string, y: number, pointerType = "touch") =>
    target.dispatchEvent(
      new PointerEvent(type, { bubbles: true, cancelable: true, clientX: 100, clientY: y, pointerId: 1, isPrimary: true, pointerType, button: 0, buttons: 1 }),
    );
  return { root, ladder, book, state, over, picks, keys, top, reached, words, send, input: root.querySelector("input")! };
}

describe("book orders", () => {
  it("cost every level at its own price", () => {
    expect(orderOf("buy", ASKS, 2)).toEqual({ side: "buy", amount: 100, cost: 40 * 101.24 + 60 * 101.26, worst: 101.26, levels: 2 });
    expect(orderFor("buy", ASKS, 70)).toEqual({ side: "buy", amount: 70, cost: 40 * 101.24 + 30 * 101.26, worst: 101.26, levels: 2 });
    expect(orderFor("sell", BIDS, 1000).amount).toBe(100);
    expect(orderFor("sell", [], 10)).toEqual({ side: "sell", amount: 0, cost: 0, worst: 0, levels: 0 });
  });
});

describe("order book", () => {
  it("lets a level that was eaten go; the others move up and a new one comes in outside", async () => {
    const { book, state, keys, top, ladder } = mount();
    expect(keys()).toEqual(["ask 101.28", "ask 101.26", "ask 101.24", "bid 101.2", "bid 101.18", "bid 101.16"]);
    expect(top("ask 101.26")).toBe(ROW);
    const element = ladder.querySelector('[data-book-level="ask 101.26"]');
    state.asks = ASKS.slice(1);
    book.refresh();
    expect(top("ask 101.26")).toBe(ROW);
    await sleep(500);
    expect(keys()).toEqual(["ask 101.3", "ask 101.28", "ask 101.26", "bid 101.2", "bid 101.18", "bid 101.16"]);
    expect(top("ask 101.26")).toBe(2 * ROW);
    expect(ladder.querySelector('[data-book-level="ask 101.26"]')).toBe(element);
    expect(ladder.querySelectorAll("[data-book-level]")).toHaveLength(6);
    expect(ladder.querySelector("[data-book-middle]")!.firstChild!.textContent).toBe("101.23");
  });

  it("leaves the levels in the page where they are when the best price is eaten, so that they can slide", async () => {
    const { book, state, ladder, keys } = mount();
    const middle = ladder.querySelector("[data-book-middle]")!.parentElement!;
    const taken: (string | undefined)[] = [];
    const watch = new MutationObserver((records) => {
      for (const record of records) for (const node of record.removedNodes) taken.push((node as HTMLElement).dataset?.bookLevel);
    });
    watch.observe(ladder, { childList: true });
    state.asks = ASKS.slice(1);
    book.refresh();
    await sleep(100);
    expect(taken).toEqual([]);
    expect(keys()).toEqual(["ask 101.3", "ask 101.28", "ask 101.26", "bid 101.2", "bid 101.18", "bid 101.16"]);
    const isAbove = (key: string) => ladder.querySelector(`[data-book-level="${key}"]`)!.compareDocumentPosition(middle) & Node.DOCUMENT_POSITION_FOLLOWING;
    expect(["ask 101.3", "ask 101.28", "ask 101.26"].every(isAbove)).toBe(true);
    watch.disconnect();
  });

  it("says what an order costs under the mouse, keeps a pressed level, lets it go again", () => {
    const { ladder, send, words, reached, over, picks } = mount();
    expect(words()).toBe("Gap 0.04");
    send(ladder, "pointermove", 30, "mouse");
    expect(words()).toBe("buy 100 for 10125");
    expect(reached()).toEqual(["ask 101.26", "ask 101.24"]);
    const press = (y: number) => ladder.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: 100, clientY: y }));
    press(30);
    send(ladder, "pointerleave", 400, "mouse");
    expect(words()).toBe("buy 100 for 10125");
    expect(picks).toHaveLength(1);
    press(30);
    expect(words()).toBe("Gap 0.04");
    expect(reached()).toEqual([]);
    expect(over.at(-1)).toBeNull();
    press(60 + MIDDLE + 5);
    expect(picks.at(-1)).toMatchObject({ side: "sell", amount: 30 });
  });

  it("slides with a finger that rested, not with one that scrolls", async () => {
    const { ladder, send, words, picks, over } = mount();
    send(ladder, "pointerdown", 50);
    send(window, "pointermove", 20);
    expect(over).toEqual([]);
    send(window, "pointercancel", 10);
    send(ladder, "pointerdown", 50);
    await sleep(230);
    expect(words()).toBe("buy 40 for 4050");
    send(window, "pointermove", 5);
    expect(words()).toMatch(/^buy 200/);
    send(window, "pointermove", 5 + 60 + MIDDLE);
    expect(words()).toMatch(/^sell 30/);
    send(window, "pointerup", 5 + 60 + MIDDLE);
    expect(picks).toHaveLength(1);
    expect(words()).toMatch(/^sell 30/);
  });

  it("rolls a size that changes now and then, and writes one that changes all the time, so that it can be read", async () => {
    const { ladder, book, state } = mount();
    const amount = ladder.querySelector<HTMLElement>('[data-book-level="ask 101.26"] [data-book-amount]')!;
    const change = async (to: number) => {
      state.asks = ASKS.map((level) => (level.price === 101.26 ? { ...level, amount: to } : level));
      book.refresh();
      await sleep(50);
    };
    await change(75);
    expect(amount.childElementCount).toBeGreaterThan(0);
    await change(82);
    expect(amount.childElementCount).toBe(0);
    expect(amount.textContent).toBe("82");
    await sleep(700);
    await change(91);
    expect(amount.childElementCount).toBeGreaterThan(0);
  });

  it("goes with a range input and marks the order of a form", async () => {
    const { input, book, words, reached, state, picks } = mount();
    input.addEventListener("keydown", (event) => book.key(event));
    input.value = "2";
    book.input();
    expect(input.getAttribute("aria-valuetext")).toBe("buy 100 for 10125");
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    expect(picks).toHaveLength(1);
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(words()).toBe("Gap 0.04");
    expect(input.value).toBe("0");
    state.order = { side: "sell", amount: 45 };
    book.refresh();
    await sleep(60);
    expect(reached()).toEqual(["bid 101.2", "bid 101.18"]);
    expect(words()).toBe(`sell 45 for ${(30 * 101.2 + 15 * 101.18).toFixed(0)}`);
  });

  it("follows the form again when its order changes after a press", async () => {
    const { book, ladder, state, words } = mount();
    ladder.querySelector<HTMLElement>('[data-book-level^="ask"]')!.click();
    expect(words()).toMatch(/^buy \d+ for/);
    state.order = { side: "buy", amount: 7 };
    book.refresh();
    await sleep(60);
    expect(words()).toMatch(/^buy 7 for/);
  });

  it("changes ten times a second without a forced layout, and stands still while it is paused", async () => {
    const { book, state, ladder } = mount();
    const amount = () => ladder.querySelector('[data-book-level="bid 101.2"] [data-book-amount]')!.firstChild!.textContent;
    for (let i = 0; i < 5; i++) {
      state.bids = BIDS.map((level) => ({ ...level, amount: level.amount + i }));
      book.refresh();
    }
    expect(amount()).toBe("30");
    await sleep(50);
    expect(amount()).toBe("34");
    state.isPaused = true;
    state.bids = BIDS;
    book.refresh();
    await sleep(400);
    expect(amount()).toBe("34");
    state.isPaused = false;
    book.refresh();
    await sleep(50);
    expect(amount()).toBe("30");
  });

  it("hands the rows to an app that draws them, one element per level, and makes no copies", async () => {
    const elements = new Map<string, HTMLElement>();
    let made = 0;
    let isDrawing = false;
    const { ladder, book, state, keys, top } = mount({
      onRows(rows) {
        for (const row of rows) {
          let element = elements.get(row.key) ?? host!.querySelector<HTMLElement>(`[data-book-level="${row.key}"]`);
          if (!element) {
            made++;
            element = document.createElement("div");
            element.dataset.bookLevel = row.key;
            element.style.cssText = `position:absolute;inset:0 0 auto;height:${ROW}px`;
          }
          elements.set(row.key, element);
          element.title = `${row.total} ${row.isReached} ${row.index}`;
          host!.querySelector("[data-book-ladder]")!.append(element);
        }
        for (const [key, element] of elements)
          if (!rows.some((row) => row.key === key)) {
            element.remove();
            elements.delete(key);
          }
        isDrawing = true;
      },
    });
    expect(isDrawing).toBe(true);
    expect(elements.get("ask 101.26")!.title).toBe("100 false 1");
    const kept = elements.get("bid 101.2");
    for (let i = 0; i < 50; i++) {
      state.bids = BIDS.map((level) => ({ ...level, amount: level.amount + i }));
      if (i === 20) state.asks = ASKS.slice(1);
      book.refresh();
      await sleep(10);
    }
    await sleep(450);
    expect(made).toBe(1);
    expect(keys()).toEqual(["ask 101.3", "ask 101.28", "ask 101.26", "bid 101.2", "bid 101.18", "bid 101.16"]);
    expect(top("ask 101.3")).toBe(0);
    expect(elements.get("bid 101.2")).toBe(kept);
    expect(elements.get("bid 101.18")!.title).toBe("178 false 1");
    book.pick("bid 101.18");
    expect(elements.get("bid 101.18")!.title).toBe("178 true 1");
    expect(elements.get("bid 101.16")!.title).toBe("247 false 2");
  });

  it("takes a level back that returns before it is gone, and leaves a button in a row to the app", async () => {
    const { ladder, book, state, keys, picks } = mount();
    state.asks = ASKS.slice(1);
    book.refresh();
    await sleep(60);
    state.asks = ASKS;
    book.refresh();
    await sleep(500);
    expect(keys()).toEqual(["ask 101.28", "ask 101.26", "ask 101.24", "bid 101.2", "bid 101.18", "bid 101.16"]);
    expect(ladder.querySelectorAll("[data-book-level]")).toHaveLength(6);
    const button = document.createElement("button");
    ladder.querySelector("[data-book-level]")!.append(button);
    button.click();
    expect(picks).toHaveLength(0);
  });

  it("works without most of its parts", async () => {
    host = document.createElement("div");
    host.innerHTML = `<div data-order-book><b data-book-middle></b></div>`;
    document.body.append(host);
    const root = host.firstElementChild as HTMLElement;
    const views: unknown[] = [];
    const book = attachOrderBook(root, {
      asks: ASKS,
      bids: BIDS,
      row: ROW,
      middle: MIDDLE,
      format: String,
      formatAmount: String,
      words: () => "",
      onView: (view) => views.push(view),
    });
    detach = () => book.destroy();
    book.pick("ask 101.26");
    book.input();
    book.refresh();
    await sleep(60);
    expect(root.textContent).toBe("101.22");
    expect(views.at(-1)).toMatchObject({ middle: 101.22, order: { amount: 100 } });
  });
});
