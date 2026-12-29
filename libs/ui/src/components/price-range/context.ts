import type {
  PriceForm,
  PriceRangeController,
  PriceRangeValue,
  PriceScale,
  PriceShelf,
} from "@rivetjs/cdk/price-range";
import { createContext, useContext } from "@rivetjs/reactivity";

import type { PriceRangeLabels } from "./labels.ts";

/** One end of the range: the lowest price, or the highest. */
export type PriceRangeEnd = "from" | "to";

/** What `usePriceRange()` gives a component of yours inside. */
export interface PriceRangeState {
  /** Both prices in the smallest unit, `null` for an end without a limit. */
  value: () => PriceRangeValue;
  /** The lower price as text, such as `€20`. */
  from: () => string;
  /** The upper price as text: `€80`, or `€200+` without a limit. */
  to: () => string;
  /** How many products there are in the range. */
  count: () => number;
  /** Whether there is no product in the range. */
  isEmpty: () => boolean;
  /** Whether both ends are open, so that every product is in. */
  isFull: () => boolean;
  /** Opens both ends, like the button does. */
  clear: () => void;
  /** Opens an empty range as far as the nearest product. */
  nearest: () => void;
}

/** What the root shares with its parts, more than an app gets. */
export interface PriceRangeContextValue {
  /** The range and what can be done with it, as an app gets it. */
  range: PriceRangeState;
  /** The behaviour, attached when somebody asks for it first. */
  controller: () => PriceRangeController | undefined;
  /** Call it when a graph is on the page: the behaviour takes hold of a new one. */
  connectGraph: () => void;
  /** Looks up a text: the one of the app, or ours. */
  label: <K extends keyof PriceRangeLabels>(key: K) => PriceRangeLabels[K];
  /** Currency and language that prices are written in. */
  money: () => PriceMoney;
  /** The ends of the scale and its steps. */
  scale: () => PriceScale;
  /** The products in columns, as the graph draws them. */
  shelf: () => PriceShelf;
  /** How the products are drawn. */
  form: () => PriceForm;
  /** What a finger holds now, `null` when it holds nothing. */
  held: () => PriceRangeEnd | "both" | null;
  /** Whether people are kept from changing the range. */
  isDisabled: () => boolean | undefined;
}

/** How all prices are written. */
export interface PriceMoney {
  /** ISO 4217 code of the currency of all prices. */
  currency: string;
  /** Language the prices are written in. */
  locale: string;
}

export const PriceRangeContext = createContext<PriceRangeContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useRange = (part: string): PriceRangeContextValue => {
  const context = useContext(PriceRangeContext);
  if (!context) throw new Error(`${part} outside PriceRange`);
  return context;
};

/** The range as numbers and as text, and what can be done with it, for a component of yours inside. */
export const usePriceRange = (): PriceRangeState => useRange("usePriceRange").range;
