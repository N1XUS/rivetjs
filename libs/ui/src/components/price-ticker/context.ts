import { createContext, useContext } from "@rivetjs/reactivity";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { ShownPrice } from "./behavior.ts";
import type { FirstRow } from "./first-row.ts";
import type { PriceTickerItem } from "./root-props.ts";
import type { TickerWords } from "./words.ts";

/** What `usePriceTicker()` gives a component of yours inside. */
export interface PriceTickerControls {
  /** Ids from top to bottom, once all rows have arrived. */
  order: () => readonly string[];
  /** Whether the prices are stopped now. */
  isPaused: () => boolean;
  /** Stops the prices, or lets them go on. */
  setPaused: (isPaused: boolean) => void;
}

/** What the root shares with its parts, more than an app gets. */
export interface TickerContextValue extends PriceTickerControls {
  /** Everything the list says, in the language of the app. */
  words: TickerWords;
  /** What stands above the list, as the app gives it. */
  label: () => Content;
  /** The items in the order of the page. */
  rows: () => readonly PriceTickerItem[];
  /** How many items there are, for the height of the list. */
  count: () => number;
  /** The price and the open that stand in the row now. */
  shown: (item: PriceTickerItem) => ShownPrice;
  /** Finds what a row shows until the cdk writes. */
  firstOf: (item: PriceTickerItem) => FirstRow;
  /** What a press on a row does, if the app wants to know. */
  onAction: () => ((id: string) => void) | undefined;
  /** Takes the element of the list for the behaviour. */
  setList: (element: HTMLElement) => void;
}

/** What the function child of `Row` gets. */
export interface PriceTickerRowState {
  /** The id of the item in this row. */
  id: string;
  /** The item with its newest price, which may not be written yet. */
  item: () => PriceTickerItem;
  /** As it stands in the row: formatted, once per frame at most. */
  price: () => string;
  /** The change in percent, as it stands in the row. */
  change: () => string;
  /** Whether the price is lower than where it opened. */
  isDown: () => boolean;
  /** `RowWords`, `RowLine` and `RowNumbers`, as we draw them. */
  defaultChildren: () => Content;
}

/** What a row shares with its pieces. */
export interface RowContextValue extends PriceTickerRowState {
  /** What the row shows until the cdk writes. */
  first: FirstRow;
}

export const TickerContext = createContext<TickerContextValue | null>(null);
export const RowContext = createContext<RowContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useTicker = (part: string): TickerContextValue => {
  const context = useContext(TickerContext);
  if (!context) throw new Error(`${part} outside PriceTicker`);
  return context;
};

/** Gives a piece what its row shares, and names the piece when there is no row. */
export const useRow = (part: string): RowContextValue => {
  const row = useContext(RowContext);
  if (!row) throw new Error(`${part} outside PriceTicker.Row`);
  return row;
};

/** The order and the pause of the list, for a component of yours inside. */
export const usePriceTicker = (): PriceTickerControls => useTicker("usePriceTicker");
