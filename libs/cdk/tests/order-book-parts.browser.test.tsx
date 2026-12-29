// `@rivetjs/cdk/order-book` in Chromium where its files meet: a slide the system takes away, keys, an app that draws the rows, late changes.
import { afterEach, expect, it } from "vitest";
import { attachOrderBook, type BookLevel, type BookOrder, type BookRow, type OrderBookOptions } from "../order-book/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const ROW = 20;
const ASKS: BookLevel[] = [
  { price: 11, amount: 10 },
  { price: 12, amount: 20 },
  { price: 13, amount: 30 },
];
const BIDS: BookLevel[] = [
  { price: 9, amount: 5 },
  { price: 8, amount: 15 },
];

let end: (() => void) | undefined;
afterEach(() => {
  end?.();
  document.body.replaceChildren();
});

const markup = ({ key, amount }: { key: string; amount: number }) =>
  `<div data-book-level="${key}" style="position:absolute;inset:0 0 auto;height:${ROW}px"><b data-book-amount style="display:inline-block">${amount}</b></div>`;

function mount(options: Partial<OrderBookOptions> = {}) {
  const page = document.createElement("div");
  page.style.cssText = "position:absolute;left:0;top:0";
  const drawn = [
    { key: "ask 12", amount: 20 },
    { key: "ask 11", amount: 10 },
    { key: "bid 9", amount: 5 },
    { key: "bid 8", amount: 15 },
  ];
  page.innerHTML = `<div data-order-book><div data-book-ladder style="position:relative;width:200px;height:${ROW * 5}px">${drawn.map(markup).join("")}
<span data-book-words></span></div><input data-book-input type="range" min="-2" max="2" value="0"></div>`;
  document.body.append(page);
  const root = page.querySelector<HTMLElement>("[data-order-book]")!;
  const ladder = root.firstElementChild as HTMLElement;
  const state: { asks: readonly BookLevel[]; isPaused?: boolean } = { asks: ASKS };
  const orders: (string | null)[] = [];
  const picks: string[] = [];
  const nameOf = (order: BookOrder | null) => order && `${order.side} ${order.amount}`;
  const book = attachOrderBook(root, {
    get asks() {
      return state.asks;
    },
    get isPaused() {
      return state.isPaused;
    },
    bids: BIDS,
    levels: 2,
    row: ROW,
    middle: ROW,
    format: String,
    formatAmount: String,
    words: (order, gap) => nameOf(order) ?? `gap ${gap}`,
    onOrder: (order) => orders.push(nameOf(order)),
    onPick: (order) => picks.push(nameOf(order)!),
    isSilent: true,
    ...options,
  });
  end = () => book.destroy();
  const words = () => root.querySelector("[data-book-words]")!.textContent;
  const row = (key: string) => ladder.querySelector<HTMLElement>(`[data-book-level="${key}"]`);
  const send = (target: EventTarget, type: string, y: number) =>
    target.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        clientX: 50,
        clientY: y,
        pointerId: 1,
        isPrimary: true,
        pointerType: "touch",
        button: 0,
        buttons: 1,
      }),
    );
  return { root, ladder, book, state, orders, picks, words, row, send, input: root.querySelector("input")! };
}

it("gives the kept level back when the system takes a slide away, and says nothing after it is gone", async () => {
  const { ladder, book, orders, picks, send, words } = mount();
  book.pick("ask 11");
  expect(words()).toBe("buy 10");
  send(ladder, "pointerdown", 5);
  await sleep(230);
  expect(words()).toBe("buy 30");
  send(window, "pointercancel", 5);
  expect(words()).toBe("buy 10");
  expect(picks).toEqual(["buy 10"]);
  send(ladder, "pointerdown", ROW * 3 + 5);
  await sleep(230);
  expect(words()).toBe("sell 5");
  book.destroy();
  const heard = orders.length;
  send(window, "pointermove", 5);
  send(window, "pointerup", 5);
  expect([orders.length, picks.length]).toEqual([heard, 1]);
});

it("keeps a level with Enter as often as it is pressed, lets go with Escape, and stays inside the book", () => {
  const { book, input, picks, words } = mount();
  input.addEventListener("keydown", (event) => book.key(event));
  const press = (key: string) => {
    const event = new KeyboardEvent("keydown", { key, cancelable: true });
    input.dispatchEvent(event);
    return event.defaultPrevented;
  };
  expect([press("Enter"), press("Escape")]).toEqual([false, false]);
  input.max = "9";
  input.value = "9";
  book.input();
  expect([press("Enter"), press("Enter"), input.value]).toEqual([true, true, "2"]);
  expect(picks).toEqual(["buy 30", "buy 30"]);
  book.blur();
  expect([words(), input.value]).toEqual(["buy 30", "2"]);
  input.value = "-1";
  book.input();
  expect(words()).toBe("sell 5");
  expect([press("Escape"), words(), input.value]).toEqual([true, "gap 2", "0"]);
});

it("tells the app that a mark made by keys alone is gone after Escape", () => {
  const { book, input, orders, words } = mount();
  input.addEventListener("keydown", (event) => book.key(event));
  input.value = "2";
  book.input();
  expect(words()).toBe("buy 30");
  orders.length = 0;
  input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", cancelable: true }));
  expect([words(), orders]).toEqual(["gap 2", [null]]);
});

it("writes an amount that changed before the script came", () => {
  const { row } = mount({
    asks: [
      { price: 11, amount: 17 },
      { price: 12, amount: 20 },
    ],
  });
  expect(row("ask 11")!.querySelector("[data-book-amount]")!.textContent).toBe("17");
  expect(row("ask 12")!.querySelector("[data-book-amount]")!.textContent).toBe("20");
});

it("lets an app keep the element of a level that comes back while it fades, marked by a form", async () => {
  let list: string[] = [];
  let drawn: readonly BookRow[] = [];
  const onRows = (rows: readonly BookRow[]) => {
    drawn = rows;
    list = rows.map((row) => row.key);
    const ladder = document.querySelector("[data-book-ladder]")!;
    for (const element of ladder.querySelectorAll<HTMLElement>("[data-book-level]")) if (!list.includes(element.dataset.bookLevel!)) element.remove();
    for (const row of rows) if (!ladder.querySelector(`[data-book-level="${row.key}"]`)) ladder.insertAdjacentHTML("beforeend", markup(row));
  };
  const { book, state, row } = mount({ onRows, order: { side: "buy", amount: 15 } });
  expect(drawn.filter((level) => level.isReached).map((level) => level.key)).toEqual(["ask 12", "ask 11"]);
  const best = row("ask 11");
  state.asks = ASKS.slice(1);
  book.refresh();
  await sleep(60);
  expect(list).toEqual(["ask 13", "ask 12", "ask 11", "bid 9", "bid 8"]);
  expect([best?.getAttribute("aria-hidden"), drawn[2]!.isReached]).toEqual(["true", false]);
  state.asks = ASKS;
  book.refresh();
  await sleep(60);
  expect(row("ask 11")).toBe(best);
  expect([best!.hasAttribute("aria-hidden"), best!.style.opacity, best!.style.transform]).toEqual([false, "", `translateY(${ROW}px)`]);
  await sleep(350);
  expect(list).toEqual(["ask 12", "ask 11", "bid 9", "bid 8"]);
});

it("writes what changed while it was paused for long, without rolling it", async () => {
  const { book, state, row } = mount();
  state.isPaused = true;
  state.asks = ASKS.map((level) => ({ ...level, amount: level.amount + 1 }));
  book.refresh();
  await sleep(350);
  const amount = row("ask 11")!.firstElementChild!;
  expect(amount.textContent).toBe("10");
  state.isPaused = false;
  book.refresh();
  await sleep(50);
  expect([amount.textContent, amount.childElementCount]).toEqual(["11", 0]);
});
