import { clamp } from "../gestures/utils.ts";

/** `[from, to]` in the smallest unit. An end that is `null` is open: no lower or no upper limit. */
export type PriceRangeValue = readonly [from: number | null, to: number | null];

/** The scale of prices. They are whole numbers of the smallest unit (cents), like everywhere in `../money`. */
export interface PriceScale {
  /** Price at the left end of the graph. */
  min: number;
  /** Right end of the graph. What costs more stands in the last column. */
  max: number;
  /** A dragged price rests on these. A typed one does not have to. */
  step: number;
}

/** The products, as their prices or as numbers of them. */
export interface PriceSource {
  /** The price of every product, in any order. */
  values?: readonly number[];
  /** Instead of `values`: how many products there are in each part of the scale, all parts equally wide. For shops with thousands. */
  counts?: readonly number[];
}

/** Products in columns. It does not know about a range, so it looks the same for every range. */
export interface PriceShelf extends PriceScale {
  /** How many products each column has. */
  counts: readonly number[];
  /** Prices per column, lowest first. Without them the products of a column are spread evenly over it. */
  prices?: readonly (readonly number[])[];
  /** What a column is wide, in money. */
  width: number;
  /** How many products the highest column has. */
  most: number;
  /** How many products there are in all columns. */
  total: number;
  /** How crowded it is around a price, 0 to 1: `HILL_POINTS` points from `-HILL_SPILL` to `1 + HILL_SPILL` of the scale. */
  hill: readonly number[];
}

/** More columns would be too thin to see on a phone. */
const MOST_COLUMNS = 48;
/** On how many points the height of the hill is known. */
export const HILL_POINTS = 121;
/** The hill runs on past both ends, because the graph is a little wider than the scale. */
export const HILL_SPILL = 0.1;
/** How far one product spreads, in columns. */
const SPREAD = 1.1;
/** So many products stand for a column when their prices are not known. */
const MOST_STAND_INS = 8;
/** Keeps a sum with a rounding error from being one step more or less. */
const TINY = 1e-9;

/** How many steps a scale has, the last one may be shorter. */
const stepsOf = ({ min, max, step }: PriceScale): number => Math.max(1, Math.ceil((max - min) / step - TINY));

/** Puts the products into columns, one for each step or for a few of them. */
export function priceShelf({ values, counts: given, ...scale }: PriceSource & PriceScale): PriceShelf {
  const parts = values ? stepsOf(scale) : (given?.length ?? 1);
  const partWidth = values ? scale.step : (scale.max - scale.min) / parts;
  // Neighbours share a column when there are too many.
  const merged = Math.ceil(parts / MOST_COLUMNS);
  const width = partWidth * merged;
  const columns = Math.ceil(parts / merged);

  const prices = values && sortIntoColumns(values, columns, scale.min, width);
  const counts = prices?.map((column) => column.length) ?? new Array<number>(columns).fill(0);
  if (!prices) given?.forEach((products, i) => (counts[Math.floor(i / merged)]! += products));

  const total = counts.reduce((sum, products) => sum + products, 0);
  const shelf = { ...scale, counts, prices, width, most: Math.max(1, ...counts), total };
  return { ...shelf, hill: hillOf(shelf) };
}

/** Sorts prices into columns. What costs more than the last one can hold stands in it too. */
function sortIntoColumns(values: readonly number[], columns: number, min: number, width: number): number[][] {
  const prices = Array.from({ length: columns }, (): number[] => []);
  for (const price of values) prices[clamp(Math.floor((price - min) / width), 0, columns - 1)]!.push(price);
  for (const column of prices) column.sort((a, b) => a - b);
  return prices;
}

/** Makes the hill: every product is a small bell, the hill is their sum, and its top is 1. */
function hillOf(shelf: Omit<PriceShelf, "hill">): number[] {
  // Bells stand on a fine grid, so thousands of products cost no more than a hundred.
  const cells = (HILL_POINTS - 1) * 2;
  const span = 1 + 2 * HILL_SPILL;
  const grid = gridOf(shelf, cells, span);
  const spread = (SPREAD * shelf.width) / (shelf.max - shelf.min) / (span / cells);
  const reach = Math.ceil(spread * 3);
  const hill = Array.from({ length: HILL_POINTS }, (_, i) => {
    const middle = i * 2;
    const last = Math.min(cells, middle + reach);
    let sum = 0;
    for (let cell = Math.max(0, middle - reach); cell <= last; cell++) {
      if (grid[cell]) sum += grid[cell]! * Math.exp(-(((cell - middle) / spread) ** 2));
    }
    return sum;
  });
  const top = Math.max(...hill) || 1;
  return hill.map((height) => height / top);
}

/** Puts every product on the grid, shared between the two cells it stands between. */
function gridOf(shelf: Omit<PriceShelf, "hill">, cells: number, span: number): Float64Array {
  const grid = new Float64Array(cells + 1);
  shelf.counts.forEach((products, column) => {
    // Many products without prices: a few heavy ones stand for them.
    const drawn = shelf.prices ? products : Math.min(products, MOST_STAND_INS);
    const weight = products / drawn;
    for (let k = 0; k < drawn; k++) {
      const share = (priceAt(shelf, column, k, drawn) - shelf.min) / (shelf.max - shelf.min);
      const cell = ((clamp(share, 0, 1) + HILL_SPILL) / span) * cells;
      const low = Math.min(cells - 1, Math.floor(cell));
      grid[low]! += (1 - (cell - low)) * weight;
      grid[low + 1]! += (cell - low) * weight;
    }
  });
  return grid;
}

/** Tells the price of product `k` of a column: the real one, or its place when all are spread evenly. */
export function priceAt(
  shelf: Pick<PriceShelf, "min" | "width" | "prices" | "counts">,
  column: number,
  k: number,
  count = shelf.counts[column]!,
): number {
  return shelf.prices?.[column]![k] ?? shelf.min + (column + (k + 0.5) / count) * shelf.width;
}

/** Tells which products of a column are in the range: from `low` up to, but not including, `high`. */
export function litIn(
  shelf: PriceShelf,
  column: number,
  [from, to]: PriceRangeValue,
): [low: number, high: number] {
  const count = shelf.counts[column]!;
  const start = shelf.min + column * shelf.width;
  // A whole column needs no look at its products. What costs more than `max` stands in the last one.
  const isLast = column === shelf.counts.length - 1;
  let low = 0;
  let high = count;
  if (from !== null && (from > start || column === 0))
    while (low < count && priceAt(shelf, column, low) < from) low++;
  if (to !== null && (to < start + shelf.width || isLast))
    while (high > low && priceAt(shelf, column, high - 1) > to) high--;
  return [low, high];
}

/** Counts the products that are in the range. */
export const countInRange = (shelf: PriceShelf, value: PriceRangeValue): number =>
  shelf.counts.reduce((sum, _, column) => {
    const [low, high] = litIn(shelf, column, value);
    return sum + high - low;
  }, 0);

/** Gives both ends as prices, an open one as the end of the scale. */
export const endsOf = ([from, to]: PriceRangeValue, { min, max }: PriceScale): [from: number, to: number] => {
  const low = clamp(from ?? min, min, max);
  return [low, clamp(to ?? max, low, max)];
};

/** Gives two prices as a range: an end that stands at the end of the scale is open. */
export const valueOf = (from: number, to: number, { min, max }: PriceScale): PriceRangeValue => [
  from <= min ? null : from,
  to >= max ? null : to,
];

/** The nearest price a dragged handle may rest on. */
export const restOf = (price: number, { min, max, step }: PriceScale): number =>
  clamp(min + Math.round((price - min) / step) * step, min, max);

/** Puts one handle at `price`, on a step and at least one step away from the other one. */
export function reachOf(end: 0 | 1, price: number, other: number, scale: PriceScale): number {
  const { min, max, step } = scale;
  const rest = restOf(price, scale);
  const otherSteps = (other - min) / step;
  if (end) {
    const lowest = min + Math.ceil(otherSteps + 1 - TINY) * step;
    return clamp(rest, Math.min(max, lowest), max);
  }
  const highest = min + Math.floor(otherSteps - 1 + TINY) * step;
  return clamp(rest, min, Math.max(min, highest));
}

/** The next step above or below a price, or `count` steps further. A typed price goes to the step beside it first. */
export const stepFrom = (price: number, count: number, { min, step }: PriceScale): number => {
  const at = (price - min) / step;
  const from = count > 0 ? Math.floor(at + TINY) : Math.ceil(at - TINY);
  return min + (from + count) * step;
};

/** The range that lets the nearest product in: only the end that is closer to it moves. `null` without any product. */
export function nearestRange(shelf: PriceShelf, value: PriceRangeValue): PriceRangeValue | null {
  const [from, to] = endsOf(value, shelf);
  const nearest = nearestPrice(shelf, from, to);
  if (nearest === undefined) return null;
  const { min, step } = shelf;
  // The step beside it, so that the handle does not stand on the product.
  if (nearest < from)
    return valueOf(Math.max(min, min + Math.floor((nearest - min) / step) * step), to, shelf);
  return valueOf(from, min + Math.ceil((Math.max(nearest, to) - min) / step) * step, shelf);
}

/** The price of the product that is nearest to the range, or in it. */
function nearestPrice(shelf: PriceShelf, from: number, to: number): number | undefined {
  let nearest: number | undefined;
  let least = Infinity;
  shelf.counts.forEach((count, column) => {
    for (let k = 0; k < count; k++) {
      const price = priceAt(shelf, column, k);
      const distance = Math.max(from - price, price - to, 0);
      if (distance < least) [nearest, least] = [price, distance];
    }
  });
  return nearest;
}
