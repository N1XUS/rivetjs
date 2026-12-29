/** The words of the component, to replace with those of your language. */
export interface OrderBookLabels {
  /** Names the table for a screen reader. */
  book: string;
  /** Names the column of the prices, read out only. */
  price: string;
  /** Names the column of the amounts, read out only. */
  amount: string;
  /** Names the control that goes through the levels with keys. */
  depth: string;
  /** Stands beside the middle price: how far the sides are apart. */
  gap: (gap: string) => string;
  /** Stands there while levels to buy from are marked. */
  buy: (amount: string, cost: string) => string;
  /** Stands there while levels to sell to are marked. */
  sell: (amount: string, cost: string) => string;
  /** Names the button that stops the book. */
  pause: string;
}

export const DEFAULT_LABELS: OrderBookLabels = {
  book: "Order book",
  price: "Price",
  amount: "Amount",
  depth: "Depth of an order",
  gap: (gap) => `Gap ${gap}`,
  buy: (amount, cost) => `Buy ${amount} for ${cost}`,
  sell: (amount, cost) => `Sell ${amount} for ${cost}`,
  pause: "Pause",
};
