// The orders waiting on both sides of a price.
//
//   [data-order-book]
//     [data-book-ladder]                 position: relative
//       [data-book-level="ask 101.24"]   one level: position: absolute, one row high, placed by transform
//         [data-book-bar]                scaled along x: how much there is up to here
//         [data-book-price], [data-book-amount]      text
//       [data-book-middle], [data-book-words]        text between the sides
//       input[type=range]                −levels … levels: below zero the bids, above it the asks
//
// Every price has its own row, so a level that is eaten goes and the others move up. Rows are placed by the style sheet's transitions:
// a book that changes ten times a second reads and causes no layout. Slide over the levels with a mouse, or with a finger that rested a
// moment (a quick movement scrolls the page); a press keeps the level.
import { startDrawing, stopDrawing, wakeDrawing } from "../effects/loop.ts";
import { attachHold, clamp, tick } from "../gestures/index.tsx";
import { rollNumber, stopNumberRoll } from "../text-transition/index.tsx";
import { depthOf, orderFor, orderOf, type BookLevel, type BookOrder, type BookSide } from "./book.ts";

export interface OrderBookOptions {
  /** Best price first. */
  asks: readonly BookLevel[];
  /** Best price first. */
  bids: readonly BookLevel[];
  /** Rows on each side. @default 6 */
  levels?: number;
  /** Heights in pixels: of a row, and of the place between the sides. */
  row: number;
  middle: number;
  /** An order somebody else is filling in: the levels it would take are marked. */
  order?: { side: BookOrder["side"]; amount: number };
  isPaused?: boolean;
  format: (price: number) => string;
  formatAmount: (amount: number) => string;
  /** Decimal sign in `format`. @default "." */
  decimal?: string;
  /** What stands beside the middle price. */
  words: (order: BookOrder | null, gap: number) => string;
  /** The order the finger or the mouse is over; `null` when it is over none. */
  onOrder?: (order: BookOrder | null) => void;
  /** A level was pressed, let go or chosen with Enter. */
  onPick?: (order: BookOrder) => void;
  /** No ticks in the hand. */
  isSilent?: boolean;
}

export interface OrderBookController {
  readonly order: BookOrder | null;
  /** Hand over a `pointerdown` that came before the controller, or a `click`. */
  press(event: PointerEvent | MouseEvent): void;
  /** `pointermove` and `pointerleave` of a mouse. */
  hover(event: PointerEvent): void;
  /** `keydown`, `input` and `blur` of the range input. */
  key(event: KeyboardEvent): void;
  input(): void;
  blur(): void;
  /** Another book. Costs nothing until the next frame. */
  refresh(): void;
  destroy(): void;
}

interface Row {
  readonly element: HTMLElement;
  readonly bar: HTMLElement;
  readonly amount: HTMLElement;
  value: number;
  /** When its size changed last. */
  changed: number;
  /** It is new and stands one place further out for one frame, so that it slides in. */
  isFresh: boolean;
}

/** Counted from the middle. */
interface Reach {
  side: BookSide;
  count: number;
}

const REST = 180;
/** A size that changes again within this time is written, not rolled: digits that never rest cannot be read. */
const RESTLESS = 600;

export const bookKey = (side: BookSide, price: number): string => `${side} ${price}`;

export function attachOrderBook(root: HTMLElement, options: OrderBookOptions): OrderBookController {
  const ladder = root.querySelector<HTMLElement>("[data-book-ladder]")!;
  const middle = root.querySelector<HTMLElement>("[data-book-middle]");
  const said = root.querySelector<HTMLElement>("[data-book-words]");
  const input = root.querySelector<HTMLInputElement>("input[type=range]");
  const pattern = ladder.querySelector<HTMLElement>("[data-book-level]")?.cloneNode(true) as HTMLElement | undefined;
  const rows = new Map<string, Row>();
  const leaving = new Set<HTMLElement>();
  const count = (): number => options.levels ?? 6;
  let over: Reach | null = null;
  let picked: Reach | null = null;
  let order: BookOrder | null = null;
  let isDirty = false;
  let asked = 0;
  let mid: number | undefined;

  const levelsOf = (side: BookSide): readonly BookLevel[] => (side === "ask" ? options.asks : options.bids);
  const rowOf = (element: HTMLElement, value: number, isFresh: boolean): Row => ({
    element,
    bar: element.querySelector<HTMLElement>("[data-book-bar]")!,
    amount: element.querySelector<HTMLElement>("[data-book-amount]")!,
    value,
    changed: -Infinity,
    isFresh,
  });
  const make = (side: BookSide, level: BookLevel): Row => {
    const element = pattern!.cloneNode(true) as HTMLElement;
    element.dataset.bookLevel = bookKey(side, level.price);
    element.dataset.side = side;
    element.removeAttribute("data-reached");
    element.querySelector("[data-book-price]")!.textContent = options.format(level.price);
    const row = rowOf(element, level.amount, true);
    row.amount.textContent = options.formatAmount(level.amount);
    return row;
  };
  const topOf = (side: BookSide, i: number): number =>
    side === "ask" ? (count() - 1 - i) * options.row : count() * options.row + options.middle + i * options.row;

  /** What is marked: under the finger, else what was pressed, else the order of somebody else. */
  const reach = (): Reach | null => over ?? picked;
  const work = (): BookOrder | null => {
    const now = reach();
    if (now) return orderOf(now.side === "ask" ? "buy" : "sell", levelsOf(now.side), now.count);
    const given = options.order;
    return given && given.amount > 0 ? orderFor(given.side, levelsOf(given.side === "buy" ? "ask" : "bid").slice(0, count()), given.amount) : null;
  };
  const mark = (): void => {
    const before = order;
    order = work();
    const side: BookSide = order?.side === "sell" ? "bid" : "ask";
    const reached = new Set(
      order
        ? levelsOf(side)
            .slice(0, order.levels)
            .map((level) => bookKey(side, level.price))
        : [],
    );
    for (const [key, row] of rows) if (row.element.hasAttribute("data-reached") !== reached.has(key)) row.element.toggleAttribute("data-reached");
    const [ask, bid] = [options.asks[0]?.price ?? 0, options.bids[0]?.price ?? 0];
    const text = options.words(order, ask - bid);
    if (said && said.textContent !== text) said.textContent = text;
    root.toggleAttribute("data-ordering", order !== null);
    if (input) {
      const now = reach();
      input.value = String(now ? (now.side === "ask" ? now.count : -now.count) : 0);
      if (input.getAttribute("aria-valuetext") !== text) input.setAttribute("aria-valuetext", text);
    }
    if (reach() && (before?.amount !== order?.amount || before?.side !== order?.side || before?.cost !== order?.cost)) options.onOrder?.(order);
  };
  const set = (next: Reach | null, isTouch = false): void => {
    if (next?.side === over?.side && next?.count === over?.count) return;
    const had = reach();
    over = next;
    if (next && isTouch && !options.isSilent) tick(4);
    mark();
    if (had && !reach()) options.onOrder?.(null);
  };
  const pick = (next: Reach | null): void => {
    const isSame = next && picked && next.side === picked.side && next.count === picked.count;
    const had = reach();
    picked = isSame ? null : next;
    if (isSame) over = null;
    mark();
    if (picked) options.onPick?.(orderOf(picked.side === "ask" ? "buy" : "sell", levelsOf(picked.side), picked.count));
    else if (had && !reach()) options.onOrder?.(null);
  };

  const lay = (isQuiet: boolean): boolean => {
    const wanted: HTMLElement[] = [];
    const seen = new Set<string>();
    const sides = (["ask", "bid"] as const).map((side) => ({ side, levels: levelsOf(side).slice(0, count()) }));
    const depths = sides.map(({ levels }) => depthOf(levels));
    const most = Math.max(1, ...depths.map((depth) => depth.at(-1) ?? 0));
    let hasFresh = false;
    const now = performance.now();
    sides.forEach(({ side, levels }, s) => {
      const elements: HTMLElement[] = [];
      levels.forEach((level, i) => {
        const key = bookKey(side, level.price);
        seen.add(key);
        let row = rows.get(key);
        if (!row) {
          if (!pattern) return;
          rows.set(key, (row = make(side, level)));
          if (isQuiet) row.isFresh = false;
        }
        elements.push(row.element);
        if (row.value !== level.amount) {
          const text = options.formatAmount(level.amount);
          if (isQuiet || now - row.changed < RESTLESS) {
            stopNumberRoll(row.amount);
            row.amount.textContent = text;
          } else rollNumber(row.amount, text, { value: level.amount, previousValue: row.value, decimal: options.decimal ?? ".", motion: "step" });
          row.value = level.amount;
          row.changed = now;
        }
        const { style } = row.element;
        const top = topOf(side, i) + (row.isFresh ? (side === "ask" ? -options.row : options.row) : 0);
        const place = `translateY(${top}px)`;
        if (style.transform !== place) style.transform = place;
        style.opacity = row.isFresh ? "0" : "";
        const scale = `scaleX(${(depths[s]![i]! / most).toFixed(3)})`;
        if (row.bar.style.transform !== scale) row.bar.style.transform = scale;
        if (row.isFresh) hasFresh = true;
        row.isFresh = false;
      });
      // Read from top to bottom: the asks begin with the worst price.
      wanted.push(...(side === "ask" ? elements.reverse() : elements));
    });
    let after: ChildNode | null = null;
    for (const element of wanted.reverse()) {
      let next = element.nextElementSibling;
      while (next && (leaving.has(next as HTMLElement) || !(next as HTMLElement).dataset.bookLevel)) next = next.nextElementSibling;
      if (!element.isConnected || next !== after) ladder.insertBefore(element, after);
      after = element;
    }
    for (const [key, row] of rows) {
      if (seen.has(key)) continue;
      rows.delete(key);
      row.element.removeAttribute("data-reached");
      row.element.setAttribute("aria-hidden", "true");
      row.element.style.opacity = "0";
      leaving.add(row.element);
      setTimeout(
        () => {
          stopNumberRoll(row.amount);
          leaving.delete(row.element);
          row.element.remove();
        },
        isQuiet ? 0 : 300,
      );
    }
    const [ask, bid] = [options.asks[0]?.price, options.bids[0]?.price];
    const next = ask !== undefined && bid !== undefined ? (ask + bid) / 2 : (ask ?? bid);
    if (middle && next !== undefined && next !== mid) {
      if (isQuiet || mid === undefined) {
        stopNumberRoll(middle);
        const text = options.format(next);
        if (middle.textContent !== text) middle.textContent = text;
      } else
        rollNumber(middle, options.format(next), {
          value: next,
          previousValue: mid,
          decimal: options.decimal ?? ".",
          motion: "step",
          tint: next > mid ? "var(--order-book-up)" : "var(--order-book-down)",
        });
      mid = next;
    }
    mark();
    return hasFresh;
  };

  /* Which level is where the finger is. */
  let box: DOMRect | undefined;
  const forgetBox = (): void => {
    box = undefined;
  };
  const at = (event: MouseEvent): Reach | null => {
    box ??= ladder.getBoundingClientRect();
    const y = event.clientY - box.top;
    const asks = count() * options.row;
    if (event.clientX < box.left - 40 || event.clientX > box.right + 40) return null;
    if (y < asks) return { side: "ask", count: clamp(count() - Math.floor(y / options.row), 1, count()) };
    if (y > asks + options.middle) return { side: "bid", count: clamp(Math.floor((y - asks - options.middle) / options.row) + 1, 1, count()) };
    return null;
  };
  const hold = attachHold(ladder, {
    delay: REST,
    slack: 6,
    canStart: (event) => event.pointerType !== "mouse",
    onHold(event) {
      forgetBox();
      set(at(event), true);
    },
    onMove: (event) => set(at(event), true),
    onEnd(event, { isCancelled }) {
      const last = over;
      set(null);
      if (last && event && !isCancelled) {
        picked = null;
        pick(last);
      }
    },
  });
  const click = (event: MouseEvent): void => {
    forgetBox();
    const next = at(event);
    if (next) pick(next);
    else if (picked) pick(null);
  };
  const view = root.ownerDocument.defaultView!;
  view.addEventListener("scroll", forgetBox, { capture: true, passive: true });
  view.addEventListener("resize", forgetBox);

  // The rows of the server.
  for (const side of ["ask", "bid"] as const)
    for (const level of levelsOf(side)) {
      const element = ladder.querySelector<HTMLElement>(`[data-book-level="${bookKey(side, level.price)}"]`);
      if (element) rows.set(bookKey(side, level.price), rowOf(element, level.amount, false));
    }
  // Whatever the server drew that is gone by now.
  const known = new Set([...rows.values()].map((row) => row.element));
  for (const element of ladder.querySelectorAll<HTMLElement>("[data-book-level]")) if (!known.has(element)) element.remove();
  lay(true);
  const givenKey = (): string => (options.order ? `${options.order.side} ${options.order.amount}` : "");
  let given = givenKey();
  const wake = (): void => {
    // Another order in the form is newer than the level that was pressed.
    const next = givenKey();
    if (next !== given) picked = null;
    given = next;
    if (!isDirty) asked = performance.now();
    isDirty = true;
    wakeDrawing(root);
  };
  startDrawing(root, {
    interval: 0,
    draw() {
      if (!isDirty || options.isPaused) return false;
      isDirty = lay(performance.now() - asked > 300);
      if (isDirty) asked = performance.now();
      return isDirty;
    },
    resize: forgetBox,
  });

  return {
    get order() {
      return order;
    },
    press(event) {
      if (event.type === "pointerdown") hold.press(event as PointerEvent);
      else click(event);
    },
    hover(event) {
      if (event.pointerType === "mouse") set(event.type === "pointerleave" ? null : at(event));
    },
    key(event) {
      if (event.key === "Escape" && reach()) {
        event.preventDefault();
        over = null;
        pick(null);
      } else if (event.key === "Enter" && over) {
        event.preventDefault();
        const next = over;
        picked = null;
        pick(next);
      }
    },
    input() {
      const value = clamp(Math.round(input?.valueAsNumber ?? 0) || 0, -count(), count());
      set(value ? { side: value > 0 ? "ask" : "bid", count: Math.abs(value) } : null);
    },
    blur() {
      set(null);
    },
    refresh: wake,
    destroy() {
      stopDrawing(root);
      hold.destroy();
      view.removeEventListener("scroll", forgetBox, { capture: true });
      view.removeEventListener("resize", forgetBox);
      for (const row of rows.values()) stopNumberRoll(row.amount);
      if (middle) stopNumberRoll(middle);
    },
  };
}
