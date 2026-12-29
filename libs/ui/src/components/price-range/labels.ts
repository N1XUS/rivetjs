/** The words of the component, to replace with those of your language. */
export interface PriceRangeLabels {
  /** Name of the lower field and of the lower handle. */
  from: string;
  /** Name of the upper field and of the upper handle. */
  to: string;
  /** On the button that opens both ends. */
  any: string;
  /** Writes the upper field without an upper limit. `max` is formatted: "200+". */
  open: (max: string) => string;
  /** On the button that shows the products, and said after a change. */
  show: (count: number) => string;
  /** The same when there is no product in the range. A press on the button then opens the range as far as the nearest one. */
  empty: string;
  /** What a screen reader hears on the lower handle without a limit. */
  noLowerLimit: string;
  /** What a screen reader hears on the upper handle without a limit. */
  noUpperLimit: string;
}

export const DEFAULT_LABELS: PriceRangeLabels = {
  from: "Lowest price",
  to: "Highest price",
  any: "Any price",
  open: (max) => `${max}+`,
  show: (count) => (count === 1 ? "Show 1 product" : `Show ${count} products`),
  empty: "Nothing here. Show the nearest",
  noLowerLimit: "No lower limit",
  noUpperLimit: "No upper limit",
};
