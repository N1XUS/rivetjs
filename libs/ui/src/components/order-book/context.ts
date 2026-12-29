import type { BookOrder, BookRow, BookSide, OrderBookController } from "@rivetjs/cdk/order-book";
import { createContext, useContext } from "@rivetjs/reactivity";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { BookWriter } from "./writer.ts";

/** What `useOrderBook()` gives a component of yours inside. */
export interface OrderBookState {
  /** The order that is marked: under the finger, pressed, or the one of a form. */
  order: () => BookOrder | null;
  /** The price in the middle between the best ones. */
  middle: () => number;
  /** The distance between the two best prices. */
  gap: () => number;
  /** Tells whether the book stands still. */
  isPaused: () => boolean;
  /** Stops the book, or lets it run again. */
  setPaused: (isPaused: boolean) => void;
}

/** What the root shares with its parts, more than an app gets. */
export interface OrderBookContextValue {
  /** The part of it that an app may read too. */
  book: OrderBookState;
  /** Writes numbers and words the way the root wants them. */
  writer: BookWriter;
  /** The behaviour, attached when somebody asks for it first. */
  attach: () => OrderBookController | undefined;
  /** There is a ladder, or another one: the behaviour has to follow. */
  refresh: () => void;
  /** What the app wants to stand above the book. */
  label: () => Content;
  /** Rows on each side of the book. */
  levels: number;
  /** Height of a row in pixels. */
  rowHeight: () => number;
  /** Height of the place between the sides in pixels. */
  middleHeight: () => number;
  /** The rows of the first picture, which the server draws. */
  firstRows: () => Record<BookSide, BookRow[]>;
  /** The words between the sides in the first picture. */
  words: () => string;
  /**
   * Read by every row, and changed before the cdk writes into them: rows of a resumed page adopted later would be made
   * again.
   */
  wake: () => boolean;
  /** The rows are drawn from here from now on. Returns the live list. */
  drawRows: () => () => readonly BookRow[];
}

export const OrderBookContext = createContext<OrderBookContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useBook = (part: string): OrderBookContextValue => {
  const context = useContext(OrderBookContext);
  if (!context) throw new Error(`${part} outside OrderBook`);
  return context;
};

/** The marked order, the middle price and the pause, for a component of yours inside. */
export const useOrderBook = (): OrderBookState => useBook("useOrderBook").book;

export const RowContext = createContext<(() => BookRow) | null>(null);

/** Gives a piece of a row the level it belongs to. */
export const useRow = (part: string): (() => BookRow) => {
  const row = useContext(RowContext);
  if (!row) throw new Error(`${part} outside OrderBook.Row`);
  return row;
};
