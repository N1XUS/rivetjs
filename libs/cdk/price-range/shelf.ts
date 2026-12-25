// Prices of a shelf of products, and a range on it. Pure functions, the same on the server and in the browser. Prices are whole numbers
// of the smallest unit (cents), like everywhere in `../money`.
import { clamp } from "../gestures/utils.ts";

/** `[from, to]` in the smallest unit. An end that is `null` is open: no lower or no upper limit. */
export type PriceRangeValue = readonly [from: number | null, to: number | null];

export interface PriceScale {
  /** Left end of the graph. */
  min: number;
  /** Right end of the graph. What costs more stands in the last column. */
  max: number;
  /** A dragged price rests on these. A typed one does not have to. */
  step: number;
}

export interface PriceSource {
  /** The price of every product, in any order. */
  values?: readonly number[];
  /** Instead of `values`: how many products there are in each part of the scale, all parts equally wide. For shops with thousands. */
  counts?: readonly number[];
}

/** Products in columns. It does not know about a range, so it looks the same for every range. */
export interface PriceShelf extends PriceScale {
  /** Products per column. */
  counts: readonly number[];
  /** Prices per column, lowest first. Without them the products of a column are spread evenly over it. */
  prices?: readonly (readonly number[])[];
  /** What a column is wide, in money. */
  width: number;
  /** Products in the highest column. */
  most: number;
  total: number;
  /** How crowded it is around a price, 0 to 1: `HILL_POINTS` points from `-HILL_SPILL` to `1 + HILL_SPILL` of the scale. */
  hill: readonly number[];
}

/** More columns would be too thin to see on a phone. */
const MOST_COLUMNS = 48;
export const HILL_POINTS = 121;
/** The hill runs on past both ends, because the graph is a little wider than the scale. */
export const HILL_SPILL = 0.1;
/** How far one product spreads, in columns. */
const SPREAD = 1.1;

const stepsOf = ({ min, max, step }: PriceScale): number => Math.max(1, Math.ceil((max - min) / step - 1e-9));

export function priceShelf({ values, counts: given, ...scale }: PriceSource & PriceScale): PriceShelf {
  const parts = values ? stepsOf(scale) : (given?.length ?? 1);
  const size = values ? scale.step : (scale.max - scale.min) / parts;
  // Neighbours share a column when there are too many.
  const merged = Math.ceil(parts / MOST_COLUMNS);
  const count = Math.ceil(parts / merged);
  const width = size * merged;
  const counts = new Array<number>(count).fill(0);
  let prices: number[][] | undefined;
  if (values) {
    prices = counts.map(() => []);
    for (const price of values) prices[clamp(Math.floor((price - scale.min) / width), 0, count - 1)]!.push(price);
    prices.forEach((column, i) => (counts[i] = column.sort((a, b) => a - b).length));
  } else given?.forEach((products, i) => (counts[Math.floor(i / merged)]! += products));

  const shelf = { ...scale, counts, prices, width, most: Math.max(1, ...counts), total: counts.reduce((all, products) => all + products, 0) };
  return { ...shelf, hill: hillOf(shelf) };
}

/** Every product is a small bell, the hill is their sum. Bells stand on a fine grid, so thousands of products cost no more than a hundred. */
function hillOf(shelf: Omit<PriceShelf, "hill">): number[] {
  const cells = (HILL_POINTS - 1) * 2;
  const span = 1 + 2 * HILL_SPILL;
  const grid = new Float64Array(cells + 1);
  shelf.counts.forEach((products, column) => {
    // Many products without prices: a few heavy ones stand for them.
    const drawn = shelf.prices ? products : Math.min(products, 8);
    for (let k = 0; k < drawn; k++) {
      const at = clamp((priceAt(shelf, column, k, drawn) - shelf.min) / (shelf.max - shelf.min), 0, 1);
      const cell = ((at + HILL_SPILL) / span) * cells;
      const low = Math.min(cells - 1, Math.floor(cell));
      grid[low]! += (1 - (cell - low)) * (products / drawn);
      grid[low + 1]! += (cell - low) * (products / drawn);
    }
  });
  const spread = (SPREAD * shelf.width) / (shelf.max - shelf.min) / (span / cells);
  const reach = Math.ceil(spread * 3);
  const hill = Array.from({ length: HILL_POINTS }, (_, i) => {
    let sum = 0;
    for (let j = Math.max(0, i * 2 - reach); j <= Math.min(cells, i * 2 + reach); j++) if (grid[j]) sum += grid[j]! * Math.exp(-(((j - i * 2) / spread) ** 2));
    return sum;
  });
  const top = Math.max(...hill) || 1;
  return hill.map((height) => height / top);
}

/** The price of product `k` of a column. */
export function priceAt(shelf: Pick<PriceShelf, "min" | "width" | "prices" | "counts">, column: number, k: number, count = shelf.counts[column]!): number {
  return shelf.prices?.[column]![k] ?? shelf.min + (column + (k + 0.5) / count) * shelf.width;
}

/** Which products of a column are in the range: from `low` up to, but not including, `high`. */
export function litIn(shelf: PriceShelf, column: number, [from, to]: PriceRangeValue): [low: number, high: number] {
  const count = shelf.counts[column]!;
  const start = shelf.min + column * shelf.width;
  // A whole column needs no look at its products. What costs more than `max` stands in the last one.
  const isLast = column === shelf.counts.length - 1;
  let low = 0;
  let high = count;
  if (from !== null && (from > start || column === 0)) while (low < count && priceAt(shelf, column, low) < from) low++;
  if (to !== null && (to < start + shelf.width || isLast)) while (high > low && priceAt(shelf, column, high - 1) > to) high--;
  return [low, high];
}

/** How many products are in the range. */
export const countInRange = (shelf: PriceShelf, value: PriceRangeValue): number =>
  shelf.counts.reduce((all, _, column) => {
    const [low, high] = litIn(shelf, column, value);
    return all + high - low;
  }, 0);

/** Both ends as prices, an open one as the end of the scale. */
export const endsOf = ([from, to]: PriceRangeValue, { min, max }: PriceScale): [from: number, to: number] => {
  const low = clamp(from ?? min, min, max);
  return [low, clamp(to ?? max, low, max)];
};

/** An end that stands at the end of the scale is open. */
export const valueOf = (from: number, to: number, { min, max }: PriceScale): PriceRangeValue => [from <= min ? null : from, to >= max ? null : to];

/** The nearest price a dragged handle may rest on. */
export const restOf = (price: number, { min, max, step }: PriceScale): number => clamp(min + Math.round((price - min) / step) * step, min, max);

/** One handle at `price`, on a step and at least one step away from the other one. */
export function reachOf(end: 0 | 1, price: number, other: number, scale: PriceScale): number {
  const { min, max, step } = scale;
  const rest = restOf(price, scale);
  if (end) return clamp(rest, Math.min(max, min + Math.ceil((other - min) / step + 1 - 1e-9) * step), max);
  return clamp(rest, min, Math.max(min, min + Math.floor((other - min) / step - 1 + 1e-9) * step));
}

/** The next step above or below a price, or `count` steps further. A typed price goes to the step beside it first. */
export const stepFrom = (price: number, count: number, { min, step }: PriceScale): number => {
  const at = (price - min) / step;
  return min + ((count > 0 ? Math.floor(at + 1e-9) : Math.ceil(at - 1e-9)) + count) * step;
};

/** The range that lets the nearest product in: only the end that is closer to it moves. `null` without any product. */
export function nearestRange(shelf: PriceShelf, value: PriceRangeValue): PriceRangeValue | null {
  const [from, to] = endsOf(value, shelf);
  let nearest: number | undefined;
  let way = Infinity;
  shelf.counts.forEach((count, column) => {
    for (let k = 0; k < count; k++) {
      const price = priceAt(shelf, column, k);
      const distance = price < from ? from - price : price > to ? price - to : 0;
      if (distance < way) [nearest, way] = [price, distance];
    }
  });
  if (nearest === undefined) return null;
  const { min, step } = shelf;
  // The step beside it, so that the handle does not stand on the product.
  if (nearest < from) return valueOf(Math.max(min, min + Math.floor((nearest - min) / step) * step), to, shelf);
  return valueOf(from, min + Math.ceil((Math.max(nearest, to) - min) / step) * step, shelf);
}
