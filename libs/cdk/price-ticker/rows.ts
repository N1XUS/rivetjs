import { springValue, type SpringValue } from "../gestures/index.tsx";
import { rollNumber, stopNumberRoll } from "../text-transition/index.tsx";
import { LINE } from "./line.ts";
import { createRowLine, type RowLine } from "./row-line.ts";
import { moveOf } from "./sort.ts";
import type { PriceTickerOptions, TickerPrice } from "./types.ts";

/** One row of the list, with what it shows now. */
export interface TickerRow {
  /** The id of its item. */
  readonly id: string;
  /** The row in the page. */
  readonly element: HTMLElement;
  /** Moves it up and down, counted in rows. */
  readonly place: SpringValue;
  /** Bends the small line beside the price. */
  readonly line: RowLine;
  /** The place it stands at or goes to, -1 before it has one. */
  at: number;
  /** The price it shows, `NaN` before the first one. */
  price: number;
  /** What the price is compared with. */
  open: number;
  /** The text with the price. */
  value: HTMLElement | null;
  /** The text with the change in percent. */
  change: HTMLElement | null;
  /** The box with the small line. */
  graph: HTMLElement | null;
}

/** All rows that have been written, by id. */
export interface TickerRows {
  /** Every row that is known now. */
  all(): Iterable<TickerRow>;
  /** Finds the row of an item. Another element goes on from where the old one was. */
  find(id: string): TickerRow | undefined;
  /** Writes a price. Returns whether the row has something new. */
  write(item: TickerPrice, isQuiet: boolean): boolean;
  /** Forgets rows whose item is gone. */
  prune(): void;
  /** Ends everything that still moves. */
  destroy(): void;
}

/** What `rollNumber` needs to know about a change. */
type Roll = Parameters<typeof rollNumber>[2];

/** Ends the turning digits of a row. */
const stopDigits = ({ change, value }: TickerRow): void => {
  if (value) stopNumberRoll(value);
  if (change) stopNumberRoll(change);
};

/** Writes a number: its digits turn, or without `roll` it is simply there. */
function writeNumber(element: HTMLElement, text: string, roll: Roll | undefined): void {
  if (roll) return void rollNumber(element, text, roll);
  stopNumberRoll(element);
  if (element.textContent !== text) element.textContent = text;
}

/** Leaves one element for another, which gets the text without motion. */
function replaceText(known: HTMLElement | null, next: HTMLElement | null, text: string | undefined): void {
  if (known) stopNumberRoll(known);
  if (next && text !== undefined) next.textContent = text;
}

/** Keeps the rows of the list. They are looked up when they are written: a list may make them anew. */
export function createRows(root: HTMLElement, options: PriceTickerOptions): TickerRows {
  const rows = new Map<string, TickerRow>();

  /** Creates the line of a new row. The newest price is its last point, whether the history has it or not. */
  const lineOf = ({ id, price }: TickerPrice): RowLine => {
    const prices = [...(options.history?.(id) ?? [])].slice(-LINE.points);
    if (prices.at(-1) !== price) prices.push(price);
    return createRowLine(prices);
  };
  /** Creates a row for an element. It goes on from the row before it, also halfway to another place. */
  const createRow = (id: string, element: HTMLElement, known: TickerRow | undefined): TickerRow => {
    const item = options.items.find((one) => one.id === id)!;
    const place = springValue(0, {
      pose: (at) => [[element, { transform: `translateY(${at * 100}%)` }]],
      precision: 0.004,
    });
    const parts = { value: null, change: null, graph: null };
    if (!known)
      return { id, element, place, line: lineOf(item), at: -1, price: NaN, open: item.open, ...parts };
    const { line, open, price } = known;
    const at = known.place.isMoving ? known.place.get() : known.at;
    place.set(known.place.get());
    known.place.stop();
    stopDigits(known);
    return { id, element, place, line, at, price, open, ...parts };
  };
  /** Looks for a part, unless the known one is still in the row. */
  const findPart = ({ element }: TickerRow, known: HTMLElement | null, name: string): HTMLElement | null =>
    known && element.contains(known) ? known : element.querySelector<HTMLElement>(`[data-price-${name}]`);
  /** Finds the parts again. One that was drawn anew gets what the row shows now, without motion. */
  const findParts = (row: TickerRow): void => {
    const value = findPart(row, row.value, "value");
    const change = findPart(row, row.change, "change");
    const graph = findPart(row, row.graph, "line");
    const isWritten = !Number.isNaN(row.price);
    if (value !== row.value) {
      replaceText(row.value, value, isWritten ? options.format(row.price, row.id) : undefined);
      row.value = value;
    }
    if (change !== row.change) {
      replaceText(row.change, change, isWritten ? options.formatChange(moveOf(row)) : undefined);
      row.change = change;
    }
    if (graph === row.graph) return;
    row.graph = graph;
    const path = graph?.querySelector("path") ?? null;
    const dot = graph?.querySelector<HTMLElement>("[data-price-dot]") ?? null;
    row.line.setElements({ path, dot });
    if (isWritten) row.line.draw();
  };
  const ticker: TickerRows = {
    all: () => rows.values(),
    find(id) {
      const known = rows.get(id);
      if (known?.element.isConnected) return known;
      const element = root.querySelector<HTMLElement>(`[data-price-row="${CSS.escape(id)}"]`);
      if (!element) return undefined;
      const row = createRow(id, element, known);
      rows.set(id, row);
      findParts(row);
      return row;
    },
    write({ id, price, open }, isQuiet) {
      const row = ticker.find(id);
      if (!row) return false;
      findParts(row);
      if (row.price === price && row.open === open) return false;
      const before = row.price;
      const isFirst = Number.isNaN(before);
      row.price = price;
      row.open = open;
      const share = moveOf(row);
      const roll: Roll | undefined =
        isQuiet || isFirst
          ? undefined
          : { value: price, previousValue: before, decimal: options.decimal ?? ".", motion: "step" };
      const tint = price >= before ? "var(--price-ticker-up)" : "var(--price-ticker-down)";
      if (row.value) writeNumber(row.value, options.format(price, id), roll && { ...roll, tint });
      if (row.change) writeNumber(row.change, options.formatChange(share), roll);
      row.element.dataset.direction = share < 0 ? "down" : "up";
      if (!isFirst) row.line.add(price, options.every ?? 1000, isQuiet);
      return true;
    },
    prune() {
      for (const [id, row] of rows) {
        if (options.items.some((item) => item.id === id)) continue;
        row.place.stop();
        stopDigits(row);
        rows.delete(id);
      }
    },
    destroy() {
      for (const row of rows.values()) {
        row.place.stop();
        stopDigits(row);
      }
    },
  };
  return ticker;
}
