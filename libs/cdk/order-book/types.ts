import type { BookLevel, BookOrder, BookRow } from "./book.ts";

/** What stands between the sides, and which order is marked. */
export interface BookView {
  /** The marked order, `null` when there is none. */
  order: BookOrder | null;
  /** The price in the middle between the best ones. */
  middle: number;
  /** The distance between the two best prices. */
  gap: number;
}

/** What an app passes to `attachOrderBook`. Use getters for what changes, and call `refresh` after a change. */
export interface OrderBookOptions {
  /** What is for sale, best price first. */
  asks: readonly BookLevel[];
  /** What is wanted, best price first. */
  bids: readonly BookLevel[];
  /** How many rows each side has. @default 6 */
  levels?: number;
  /** Height of one row in pixels. */
  row: number;
  /** Height of the place between the sides in pixels. */
  middle: number;
  /** An order somebody else is filling in: the levels it would take are marked. */
  order?: Pick<BookOrder, "side" | "amount">;
  /** Keeps the book as it is, whatever changes meanwhile. */
  isPaused?: boolean;
  /** Writes a price the way the page shows it. */
  format: (price: number) => string;
  /** Writes an amount the way the page shows it. */
  formatAmount: (amount: number) => string;
  /** The decimal sign that `format` uses, needed to roll digits. @default "." */
  decimal?: string;
  /** The words beside the middle price, also read out for the range input. */
  words: (order: BookOrder | null, gap: number) => string;
  /** The order the finger or the mouse is over; `null` when it is over none. */
  onOrder?: (order: BookOrder | null) => void;
  /** A level was pressed, let go or chosen with Enter. */
  onPick?: (order: BookOrder) => void;
  /** Something else is shown between the sides, or another order is marked. */
  onView?: (view: BookView) => void;
  /**
   * An app draws the rows itself, an element with `data-book-level={row.key}` for each, before this returns. Highest price
   * first; a level that leaves is in the list until it is out of sight. Without it new rows are copies of the first one in
   * the page.
   */
  onRows?: (rows: readonly BookRow[]) => void;
  /** Turns off the haptic ticks while a finger slides. */
  isSilent?: boolean;
}

/** Drives an attached order book from code, and lets go of it. */
export interface OrderBookController {
  /** The order that is marked right now, `null` without one. */
  readonly order: BookOrder | null;
  /** Hand over a `pointerdown` that came before the controller, or a `click`. */
  press(event: PointerEvent | MouseEvent): void;
  /** Takes `pointermove` and `pointerleave` of a mouse over the ladder. */
  hover(event: PointerEvent): void;
  /** Takes `keydown` of the range input: Enter keeps a level, Escape lets it go. */
  key(event: KeyboardEvent): void;
  /** Takes `input` of the range input and marks the level it stands on. */
  input(): void;
  /** Takes `blur` of the range input: nothing is under the keys any more. */
  blur(): void;
  /** Keeps the order that goes down to this level, or lets it go when it is kept. `"ask 101.24"` */
  pick(key: string): void;
  /**
   * There is another book. Costs nothing until the next frame. `isRewritten`: the numbers are written another way, so all of
   * them change.
   */
  refresh(isRewritten?: boolean): void;
  /** Stops all motion and timers and removes the listeners. */
  destroy(): void;
}
