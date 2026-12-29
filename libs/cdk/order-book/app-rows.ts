import type { BookRow, BookSides } from "./book.ts";
import { FADE_OUT, findRow } from "./rows.ts";
import type { OrderBookOptions } from "./types.ts";

/** A level that is gone from the book and still fades in the page. */
interface GoingLevel {
  /** The numbers it had last. */
  row: BookRow;
  /** Takes it out of the list when it is out of sight. */
  timer: ReturnType<typeof setTimeout>;
}

/** The list of levels for an app that draws them itself, with those that are on their way out. */
export function createAppRows(ladder: HTMLElement | null, onRows: NonNullable<OrderBookOptions["onRows"]>) {
  /** What the app was told last, best price first. */
  let told: BookSides = { ask: [], bid: [] };
  const going = new Map<string, GoingLevel>();

  /** All levels the app was told last, without those on their way out. */
  const toldRows = (): BookRow[] => [...told.ask, ...told.bid];

  /** Gives the app its list, highest price first. */
  function tell(): void {
    const leaving = [...going.values()].map(({ row }) => row);
    onRows([...toldRows(), ...leaving].sort((a, b) => b.price - a.price));
  }

  /** Keeps a level in the list until it is out of sight. */
  function letGo(row: BookRow): void {
    const timer = setTimeout(() => {
      going.delete(row.key);
      tell();
    }, FADE_OUT);
    going.set(row.key, { row: { ...row, isReached: false }, timer });
  }

  /** Takes a level back that returned before it was gone. It keeps its element. */
  function takeBack(key: string, { timer }: GoingLevel): void {
    clearTimeout(timer);
    going.delete(key);
    findRow(ladder, key)?.removeAttribute("aria-hidden");
  }

  return {
    /** Tells the app about another book, before its elements are looked up. */
    draw(book: BookSides, isQuiet: boolean): void {
      const before = toldRows();
      told = book;
      const keys = new Set(toldRows().map(({ key }) => key));
      if (!isQuiet) for (const row of before) if (!keys.has(row.key)) letGo(row);
      for (const [key, level] of going) if (keys.has(key)) takeBack(key, level);
      tell();
    },

    /** Tells the app which levels an order takes, when that changed. */
    mark(reached: ReadonlySet<string>): void {
      if (toldRows().every((row) => row.isReached === reached.has(row.key))) return;
      /** The same levels, marked anew. */
      const markAll = (rows: BookRow[]): BookRow[] =>
        rows.map((row) => ({ ...row, isReached: reached.has(row.key) }));
      told = { ask: markAll(told.ask), bid: markAll(told.bid) };
      tell();
    },

    /** Stops waiting for levels that fade out. */
    destroy(): void {
      for (const { timer } of going.values()) clearTimeout(timer);
    },
  };
}
