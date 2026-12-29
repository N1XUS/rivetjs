import { inReadingOrder } from "./book.ts";
import type { BookRow, BookSides } from "./book.ts";
import { copyRow, fadeRow, pageRow, placeRow, restRow, updateNumbers } from "./row.ts";
import type { DrawMode, PageRow } from "./row.ts";
import type { OrderBookOptions } from "./types.ts";

/** How long a level has to fade out before it leaves the page. */
export const FADE_OUT = 300;

/** What the rows need from the book around them. */
interface RowsSources {
  /** The element all rows stand in, `null` when there is none. */
  ladder: HTMLElement | null;
  /** The options of the app, read at the moment they are needed. */
  options: OrderBookOptions;
  /** Where a level stands, in pixels from the top of the ladder. */
  topOf: (level: BookRow) => number;
}

/** Finds the row of a level in the page by its key. */
export const findRow = (ladder: HTMLElement | null, key: string): HTMLElement | null =>
  ladder?.querySelector<HTMLElement>(`[data-book-level="${key}"]`) ?? null;

/** The levels in the page: one row for each price, made, placed and taken away as the book changes. */
export function createRows({ ladder, options, topOf }: RowsSources) {
  const isDrawnByApp = options.onRows !== undefined;
  const pattern = isDrawnByApp ? null : copyOfFirst(ladder);
  const rows = new Map<string, PageRow>();
  const leaving = new Set<Element>();
  let isMissing = false;

  /** Finds or makes the row of a level, `undefined` when there is nothing to draw it with. */
  function rowFor(level: BookRow, isQuiet: boolean): PageRow | undefined {
    const known = rows.get(level.key);
    if (known && (!isDrawnByApp || known.element.isConnected)) return known;
    const made = isDrawnByApp ? rowOfApp(level) : pattern && copyRow(pattern, level, options);
    if (!made) return undefined;
    if (isQuiet) made.isFresh = false;
    rows.set(level.key, made);
    return made;
  }

  /** Takes over the element an app drew. One that comes back while it fades is still in its place. */
  function rowOfApp(level: BookRow): PageRow | undefined {
    const element = findRow(ladder, level.key);
    if (element) return pageRow(element, level.amount, !element.style.opacity);
    isMissing = true;
    return undefined;
  }

  /** Puts our copies into the order they are read in, and touches only those that stand elsewhere. */
  function sortInPage(shown: readonly PageRow[]): void {
    let below: Element | null = null;
    for (const { element } of shown.toReversed()) {
      if (!element.isConnected || rowBelow(element) !== below) ladder!.insertBefore(element, below);
      below = element;
    }
  }

  /** The next level in the page, past rows that fade out and parts that are no level. */
  function rowBelow(element: HTMLElement): Element | null {
    let next = element.nextElementSibling as HTMLElement | null;
    while (next && (leaving.has(next) || !next.dataset.bookLevel))
      next = next.nextElementSibling as typeof next;
    return next;
  }

  /** Fades a row out. A copy leaves the page after that, a row of the app is taken away by the app. */
  function takeAway(row: PageRow, isQuiet: boolean): void {
    fadeRow(row);
    if (isDrawnByApp) return;
    leaving.add(row.element);
    setTimeout(
      () => {
        restRow(row);
        leaving.delete(row.element);
        row.element.remove();
      },
      isQuiet ? 0 : FADE_OUT,
    );
  }

  return {
    /** A level had no element in the last picture, because an app draws it later. */
    get isMissing(): boolean {
      return isMissing;
    },

    /** Takes over the rows of the server, and removes those whose level is gone by now. */
    adopt(book: BookSides): void {
      for (const { key, amount } of inReadingOrder(book)) {
        const element = findRow(ladder, key);
        if (!element) continue;
        const row = pageRow(element, amount, false);
        // The amount changed before the script came: the page still shows the older one.
        if (row.amount && row.amount.textContent !== options.formatAmount(amount)) row.value = NaN;
        rows.set(key, row);
      }
      if (isDrawnByApp) return;
      const known = new Set([...rows.values()].map((row) => row.element));
      for (const element of ladder?.querySelectorAll<HTMLElement>("[data-book-level]") ?? [])
        if (!known.has(element)) element.remove();
    },

    /** Draws another book. Returns whether a new row still has to slide to its place in the next frame. */
    draw(book: BookSides, mode: DrawMode): boolean {
      isMissing = false;
      const levels = inReadingOrder(book);
      const shown: PageRow[] = [];
      let isSliding = false;
      for (const level of levels) {
        const row = rowFor(level, mode.isQuiet);
        if (!row) continue;
        updateNumbers(row, level, mode, options);
        placeRow(row, level, topOf(level), options.row);
        isSliding ||= row.isFresh;
        row.isFresh = false;
        shown.push(row);
      }

      const keys = new Set(levels.map((level) => level.key));
      for (const [key, row] of rows) {
        if (keys.has(key)) continue;
        rows.delete(key);
        takeAway(row, mode.isQuiet);
      }
      // After the gone rows are marked as leaving: one still counted as standing would pull the others behind it.
      if (!isDrawnByApp) sortInPage(shown);
      return isSliding;
    },

    /** Marks the levels an order takes. */
    mark(reached: ReadonlySet<string>): void {
      for (const [key, { element }] of rows)
        if (element.hasAttribute("data-reached") !== reached.has(key))
          element.toggleAttribute("data-reached");
    },

    /** Ends all rolls that are still on their way. */
    destroy(): void {
      rows.forEach(restRow);
    },
  };
}

/** A copy of the first level in the page, to make new rows from. */
const copyOfFirst = (ladder: HTMLElement | null): HTMLElement | null => {
  const first = ladder?.querySelector<HTMLElement>("[data-book-level]");
  return first ? (first.cloneNode(true) as HTMLElement) : null;
};
