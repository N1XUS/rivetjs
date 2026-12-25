// Prices that change by themselves.
//
//   [data-price-ticker]
//     [data-price-row="id"]        position: absolute; one row high, placed by transform
//       [data-price-value]         text
//       [data-price-change]        text; the row carries [data-direction=up|down]
//       [data-price-line]          > <svg><path>, [data-price-dot]
//
// Whatever comes in between two frames is written once. Nothing is written off screen, in a hidden tab or while it is paused; then the
// newest prices are simply there. No layout is read or caused by a price: rows have one height and digits one width.
import { startDrawing, stopDrawing, wakeDrawing } from "../effects/loop.ts";
import { reducesMotion, springValue, type SpringValue } from "../gestures/index.tsx";
import { rollNumber, stopNumberRoll } from "../text-transition/index.tsx";
import { LINE, priceLine } from "./line.ts";

export interface TickerPrice {
  id: string;
  name: string;
  price: number;
  /** What it is compared with: yesterday's close. */
  open: number;
}

/** `"given"` is the order of the items, `"move"` begins with what rose most. */
export type TickerSort = "given" | "name" | "move";

export interface PriceTickerOptions {
  items: readonly TickerPrice[];
  /** Prices from before, oldest first, by id. Read once per row. */
  history?: (id: string) => readonly number[] | undefined;
  sort?: TickerSort;
  isPaused?: boolean;
  /** Milliseconds between two points of the small line. In between its last point moves. @default 1000 */
  every?: number;
  format: (price: number, id: string) => string;
  /** The change as a share: 0.018 is 1.8 %. */
  formatChange: (share: number) => string;
  /** Decimal sign in `format`. @default "." */
  decimal?: string;
  /** Rows stand in another order and have stopped moving. */
  onOrder?: (ids: readonly string[]) => void;
}

export interface PriceTickerController {
  /** Ids from top to bottom. */
  readonly order: readonly string[];
  /** Other prices, another order, paused or not. Costs nothing until the next frame. */
  refresh(): void;
  destroy(): void;
}

/** A row overtakes another one only when it is ahead by this share, or two equal ones would change places all the time. */
const AHEAD = 0.0002;

interface Row {
  readonly element: HTMLElement;
  readonly value: HTMLElement;
  readonly change: HTMLElement;
  readonly svg: SVGSVGElement | null;
  readonly path: SVGPathElement | null;
  readonly dot: HTMLElement | null;
  readonly place: SpringValue;
  at: number;
  price: number;
  open: number;
  prices: number[];
  /** When the last point of the line was added. */
  since: number;
  dotY: number;
}

export const moveOf = ({ price, open }: { price: number; open: number }): number => (open ? price / open - 1 : 0);

export function sortPrices(items: readonly TickerPrice[], sort: TickerSort = "given", before: readonly string[] = []): string[] {
  const place = new Map(before.map((id, i) => [id, i]));
  const all = [...items];
  if (sort === "name") all.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "move") {
    // From the order there is now, neighbour by neighbour: a small difference moves nobody.
    all.sort((a, b) => (place.get(a.id) ?? Infinity) - (place.get(b.id) ?? Infinity) || 0);
    const isKnown = all.every(({ id }) => place.has(id));
    if (!isKnown) all.sort((a, b) => moveOf(b) - moveOf(a));
    else
      for (let i = 1; i < all.length; i++)
        for (let j = i; j > 0 && moveOf(all[j]!) > moveOf(all[j - 1]!) + AHEAD; j--) [all[j - 1], all[j]] = [all[j]!, all[j - 1]!];
  }
  return all.map(({ id }) => id);
}

export function attachPriceTicker(root: HTMLElement, options: PriceTickerOptions): PriceTickerController {
  const rows = new Map<string, Row>();
  let order: string[] = [];
  /** Rows do not run away from under a mouse or a finger. */
  let isHeld = false;
  let isDirty = false;
  /** The order the page has. */
  let told = [...root.querySelectorAll<HTMLElement>("[data-price-row]")].map((row) => row.dataset.priceRow).join("\n");

  const find = (id: string): Row | undefined => {
    const known = rows.get(id);
    if (known?.element.isConnected) return known;
    const element = root.querySelector<HTMLElement>(`[data-price-row="${CSS.escape(id)}"]`);
    if (!element) return undefined;
    const item = options.items.find((one) => one.id === id)!;
    const part = <E extends Element>(selector: string): E | null => element.querySelector<E>(selector);
    const row: Row = {
      element,
      value: part("[data-price-value]")!,
      change: part("[data-price-change]")!,
      svg: part("[data-price-line] svg"),
      path: part("[data-price-line] path"),
      dot: part("[data-price-dot]"),
      place: springValue(0, { pose: (at) => [[element, { transform: `translateY(${at * 100}%)` }]], precision: 0.004 }),
      at: -1,
      price: Number.NaN,
      open: item.open,
      prices: [...(options.history?.(id) ?? [])].slice(-LINE.points),
      since: performance.now(),
      dotY: 0,
    };
    if (known) {
      // A list may make its rows anew. The new one goes on from where the old one was, also halfway to another place.
      const { place, at, price, open, prices, since, dotY } = known;
      Object.assign(row, { at: place.isMoving ? place.get() : at, price, open, prices, since, dotY });
      row.place.set(place.get());
      row.value.textContent = options.format(price, id);
      place.stop();
      stopNumberRoll(known.value);
    } else {
      // The newest price is the last point, whether the history has it or not.
      if (row.prices.at(-1) !== item.price) row.prices.push(item.price);
      row.dotY = priceLine(row.prices).y;
    }
    rows.set(id, row);
    return row;
  };
  const drawLine = (row: Row, isNew: boolean): void => {
    if (!row.path) return;
    const { path, y } = priceLine(row.prices);
    row.path.setAttribute("d", path);
    if (row.dot) {
      row.dot.style.transform = `translateY(${y}px)`;
      if (isNew && !reducesMotion())
        row.dot.animate({ transform: [`translateY(${row.dotY}px)`, `translateY(${y}px)`] }, { duration: 260, easing: "cubic-bezier(0.2, 0, 0, 1)" });
    }
    row.dotY = y;
    // The whole line moves on by one point.
    if (isNew && !reducesMotion())
      row.svg?.animate({ transform: [`translateX(${LINE.step}px)`, "none"] }, { duration: 260, easing: "cubic-bezier(0.2, 0, 0, 1)" });
  };
  const write = ({ id, price, open }: TickerPrice, isQuiet: boolean): void => {
    const row = find(id);
    if (!row || (row.price === price && row.open === open)) return;
    const before = row.price;
    row.price = price;
    row.open = open;
    const share = moveOf(row);
    const text = options.format(price, id);
    const rises = price >= before;
    if (isQuiet || Number.isNaN(before)) {
      stopNumberRoll(row.value);
      if (row.value.textContent !== text) row.value.textContent = text;
    } else
      rollNumber(row.value, text, {
        value: price,
        previousValue: before,
        decimal: options.decimal ?? ".",
        motion: "step",
        tint: rises ? "var(--price-ticker-up)" : "var(--price-ticker-down)",
      });
    const change = options.formatChange(share);
    if (row.change.textContent !== change) row.change.textContent = change;
    row.element.dataset.direction = share < 0 ? "down" : "up";
    if (Number.isNaN(before)) return;
    const now = performance.now();
    const isNew = now - row.since >= (options.every ?? 1000);
    if (isNew) {
      row.since = now;
      row.prices.push(price);
      if (row.prices.length > LINE.points) row.prices.shift();
    } else row.prices[row.prices.length - 1] = price;
    drawLine(row, isNew && !isQuiet);
  };
  const tell = (): void => {
    const key = order.join("\n");
    if (key === told || [...rows.values()].some((row) => row.place.isMoving)) return;
    told = key;
    options.onOrder?.(order);
  };
  const arrange = (isAtOnce: boolean): void => {
    order = sortPrices(options.items, options.sort, order);
    order.forEach((id, i) => {
      const row = find(id);
      if (!row || row.at === i) return;
      const from = row.at;
      row.at = i;
      if (from < 0 || isAtOnce) return row.place.set(i);
      // Who overtakes passes above.
      row.element.style.zIndex = i < from ? "1" : "";
      row.place.to(i, {
        stiffness: 170,
        damping: 20,
        onRest() {
          row.element.style.zIndex = "";
          tell();
        },
      });
    });
    tell();
  };
  const update = (isQuiet: boolean): void => {
    isDirty = false;
    for (const item of options.items) write(item, isQuiet);
    for (const [id, row] of rows)
      if (!options.items.some((item) => item.id === id)) {
        row.place.stop();
        stopNumberRoll(row.value);
        rows.delete(id);
      }
    if (!isHeld || order.length !== options.items.length) arrange(isQuiet);
  };

  const hold = (event: PointerEvent): void => {
    if (event.type === "pointerenter" && event.pointerType !== "mouse") return;
    isHeld = event.type === "pointerenter" || event.type === "pointerdown" || (event.type === "pointerup" && event.pointerType === "mouse");
    if (!isHeld) refresh();
  };
  const HOLDS = ["pointerenter", "pointerleave", "pointerdown", "pointerup", "pointercancel"] as const;
  for (const name of HOLDS) root.addEventListener(name, hold);

  /** Since when something waits to be written. */
  let asked = 0;
  const refresh = (): void => {
    if (!isDirty) asked = performance.now();
    isDirty = true;
    wakeDrawing(root);
  };
  update(true);
  startDrawing(root, {
    interval: 0,
    draw() {
      if (!isDirty || options.isPaused) return false;
      // It was off screen, paused or in a hidden tab: what happened meanwhile is not played, it is there.
      update(performance.now() - asked > 300);
      return false;
    },
    resize() {},
  });

  return {
    get order() {
      return order;
    },
    refresh,
    destroy() {
      stopDrawing(root);
      for (const name of HOLDS) root.removeEventListener(name, hold);
      for (const row of rows.values()) {
        row.place.stop();
        stopNumberRoll(row.value);
      }
    },
  };
}
