/** What waits at one price: one line of the book. */
export interface BookLevel {
  /** What one piece costs at this level. */
  price: number;
  /** How much is for sale or wanted at this price. */
  amount: number;
}

/** `"ask"`: people who sell, the best price is the lowest. `"bid"`: people who buy, the best price is the highest. */
export type BookSide = "ask" | "bid";

/** An order against the book, with what it takes and costs. */
export interface BookOrder {
  /** Buying takes asks, selling takes bids. */
  side: "buy" | "sell";
  /** How much is bought or sold in all. */
  amount: number;
  /** What it comes to: every level at its own price. */
  cost: number;
  /** The price of the last level it reaches. */
  worst: number;
  /** How many levels it takes, whole or in part. */
  levels: number;
}

/** A level as it is drawn, with its place and its share of the book. */
export interface BookRow extends BookLevel {
  /** `"ask 101.24"`: a level is its price, whatever waits there. */
  key: string;
  /** The side of the book the level is on. */
  side: BookSide;
  /** Place on its side, where 0 is the best price. */
  index: number;
  /** What there is from the best price up to here. */
  total: number;
  /** The same as a part of the deeper side, 0 to 1. */
  share: number;
  /** Tells whether the marked order takes this level. */
  isReached: boolean;
}

/** Both sides of the book as rows, best price first. */
export type BookSides = Record<BookSide, BookRow[]>;

/** Names a level by its side and price, for `data-book-level`. */
export const bookKey = (side: BookSide, price: number): string => `${side} ${price}`;

/** The side of the book that an order takes its levels from. */
export const sideOf = (order: Pick<BookOrder, "side">): BookSide => (order.side === "buy" ? "ask" : "bid");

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

/** How much there is from the best price up to each level. */
export function depthOf(levels: readonly BookLevel[]): number[] {
  let sum = 0;
  return levels.map((level) => (sum += level.amount));
}

/** Both sides as rows, best price first. The server draws its first picture from the same rows. */
export function bookRows(
  asks: readonly BookLevel[],
  bids: readonly BookLevel[],
  order: BookOrder | null = null,
): BookSides {
  const [askDepth, bidDepth] = [depthOf(asks), depthOf(bids)];
  const most = Math.max(1, askDepth.at(-1) ?? 0, bidDepth.at(-1) ?? 0);

  /** Turns the levels of one side into rows. */
  const rowsOf = (side: BookSide, levels: readonly BookLevel[], depth: number[]): BookRow[] => {
    const reached = order !== null && sideOf(order) === side ? order.levels : 0;
    return levels.map(({ price, amount }, index) => ({
      key: bookKey(side, price),
      side,
      price,
      amount,
      index,
      total: depth[index]!,
      share: depth[index]! / most,
      isReached: index < reached,
    }));
  };
  return { ask: rowsOf("ask", asks, askDepth), bid: rowsOf("bid", bids, bidDepth) };
}

/** All rows in the order they are read: from the highest price down to the lowest. */
export const inReadingOrder = ({ ask, bid }: BookSides): BookRow[] => [...ask.toReversed(), ...bid];
