// What an order would cost, from the levels of a book. Pure functions.

export interface BookLevel {
  price: number;
  amount: number;
}

/** `"ask"`: people who sell, the best price is the lowest. `"bid"`: people who buy, the best price is the highest. */
export type BookSide = "ask" | "bid";

export interface BookOrder {
  /** Buying takes asks, selling takes bids. */
  side: "buy" | "sell";
  amount: number;
  /** What it comes to: every level at its own price. */
  cost: number;
  /** The last level it reaches. */
  worst: number;
  /** How many levels it takes. */
  levels: number;
}

/** An order that takes the first `count` levels whole. */
export function orderOf(side: BookOrder["side"], levels: readonly BookLevel[], count: number): BookOrder {
  const taken = levels.slice(0, count);
  return {
    side,
    amount: taken.reduce((sum, level) => sum + level.amount, 0),
    cost: taken.reduce((sum, level) => sum + level.amount * level.price, 0),
    worst: taken.at(-1)?.price ?? 0,
    levels: taken.length,
  };
}

/** An order of a certain amount, best levels first. `amount` in the result is what the levels could give. */
export function orderFor(side: BookOrder["side"], levels: readonly BookLevel[], amount: number): BookOrder {
  const order: BookOrder = { side, amount: 0, cost: 0, worst: 0, levels: 0 };
  for (const level of levels) {
    if (order.amount >= amount) break;
    const part = Math.min(level.amount, amount - order.amount);
    order.amount += part;
    order.cost += part * level.price;
    order.worst = level.price;
    order.levels++;
  }
  return order;
}

/** How much there is up to each level. */
export function depthOf(levels: readonly BookLevel[]): number[] {
  let sum = 0;
  return levels.map((level) => (sum += level.amount));
}
