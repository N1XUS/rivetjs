import { stopNumberRoll } from "../text-transition/index.tsx";
import type { BookRow } from "./book.ts";
import { rollTo, writeNumber } from "./number.ts";
import type { OrderBookOptions } from "./types.ts";

/** A size that changes again within this time is written, not rolled: digits that never rest cannot be read. */
const RESTLESS = 600;

/** One level in the page, with its parts looked up once. */
export interface PageRow {
  /** The element with `data-book-level`, placed by its transform. */
  readonly element: HTMLElement;
  /** The length behind the numbers, scaled along x. */
  readonly bar: HTMLElement | null;
  /** The number that says how much waits here. */
  readonly amount: HTMLElement | null;
  /** The amount that is on show now. */
  value: number;
  /** When its amount changed last, on the clock of the page. */
  changed: number;
  /** It is new and stands one place further out for one frame, so that it slides in. */
  isFresh: boolean;
}

/** How a picture of the book is drawn. */
export interface DrawMode {
  /** Nothing rolls or slides: nobody has seen the picture before. */
  isQuiet: boolean;
  /** The numbers are written another way, so all of them change. */
  isRewritten: boolean;
}

/** Takes an element as the row of a level that shows `value` by now. */
export const pageRow = (element: HTMLElement, value: number, isFresh: boolean): PageRow => ({
  element,
  bar: element.querySelector<HTMLElement>("[data-book-bar]"),
  amount: element.querySelector<HTMLElement>("[data-book-amount]"),
  value,
  changed: -Infinity,
  isFresh,
});

/** Makes the row of a new level from a copy of one that was in the page. */
export function copyRow(pattern: HTMLElement, level: BookRow, options: OrderBookOptions): PageRow {
  const element = pattern.cloneNode(true) as HTMLElement;
  element.dataset.bookLevel = level.key;
  element.dataset.side = level.side;
  element.removeAttribute("data-reached");
  element.removeAttribute("aria-hidden");
  const row = pageRow(element, level.amount, true);
  writePrice(row, level, options);
  if (row.amount) row.amount.textContent = options.formatAmount(level.amount);
  return row;
}

/** Writes the price of a level, which only changes with the way prices are written. */
function writePrice({ element }: PageRow, level: BookRow, options: OrderBookOptions): void {
  const price = element.querySelector("[data-book-price]");
  if (price) price.textContent = options.format(level.price);
}

/** Brings the numbers of a row up to date: an amount that changes now and then rolls. */
export function updateNumbers(row: PageRow, level: BookRow, mode: DrawMode, options: OrderBookOptions): void {
  if (mode.isRewritten) writePrice(row, level, options);
  if (!row.amount || (!mode.isRewritten && row.value === level.amount)) return;

  const now = performance.now();
  const text = options.formatAmount(level.amount);
  const isRestless = now - row.changed < RESTLESS;
  if (mode.isQuiet || mode.isRewritten || isRestless) writeNumber(row.amount, text);
  else rollTo(row.amount, { from: row.value, to: level.amount, text }, options);
  row.value = level.amount;
  row.changed = now;
}

/** Places a row and its bar, `top` pixels down. A new row waits one place further out until the next frame. */
export function placeRow(row: PageRow, level: BookRow, top: number, height: number): void {
  const outwards = level.side === "ask" ? -height : height;
  const place = `translateY(${row.isFresh ? top + outwards : top}px)`;
  const { style } = row.element;
  if (style.transform !== place) style.transform = place;
  style.opacity = row.isFresh ? "0" : "";

  const length = `scaleX(${level.share.toFixed(3)})`;
  if (row.bar && row.bar.style.transform !== length) row.bar.style.transform = length;
}

/** Fades out the row of a level that is gone from the book. */
export function fadeRow({ element }: PageRow): void {
  element.removeAttribute("data-reached");
  element.setAttribute("aria-hidden", "true");
  element.style.opacity = "0";
}

/** Ends a roll of its amount before the row goes. */
export const restRow = ({ amount }: PageRow): void => {
  if (amount) stopNumberRoll(amount);
};
