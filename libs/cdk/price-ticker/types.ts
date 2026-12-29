/** One item of the list with its price now. */
export interface TickerPrice {
  /** Tells this one apart from all others. */
  id: string;
  /** What people call it, for the order by name. */
  name: string;
  /** The price of this moment, as a plain number. */
  price: number;
  /** What it is compared with: yesterday's close. */
  open: number;
}

/** `"given"` is the order of the items, `"move"` begins with what rose most. */
export type TickerSort = "given" | "name" | "move";

/** What an app gives the ticker. Every member is read when it is needed, so getters stay live. */
export interface PriceTickerOptions {
  /** Every item with its price now. */
  items: readonly TickerPrice[];
  /** Prices from before, oldest first, by id. Read once per row. */
  history?: (id: string) => readonly number[] | undefined;
  /** Which row stands above which. @default "given" */
  sort?: TickerSort;
  /** Nothing is written until it goes on. */
  isPaused?: boolean;
  /** Milliseconds between two points of the small line. In between its last point moves. @default 1000 */
  every?: number;
  /** Writes a price in the words of the app. */
  format: (price: number, id: string) => string;
  /** The change as a share: 0.018 is 1.8 %. */
  formatChange: (share: number) => string;
  /** The decimal sign that `format` writes. @default "." */
  decimal?: string;
  /** Prices of these rows were written: once per frame at most, never while it is paused or off screen. */
  onPrices?: (ids: readonly string[]) => void;
  /** Rows stand in another order and have stopped moving. */
  onOrder?: (ids: readonly string[]) => void;
}

/** What `attachPriceTicker` returns to hand on new prices. */
export interface PriceTickerController {
  /** Ids from top to bottom, as the rows stand or will stand. */
  readonly order: readonly string[];
  /** Other prices, another order, paused or not. Costs nothing until the next frame. */
  refresh(): void;
  /** Lets go of the rows, the listeners and the frame loop. */
  destroy(): void;
}
