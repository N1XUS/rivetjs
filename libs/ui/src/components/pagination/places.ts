/** A page number, or one of the two gaps. The gaps have names, as each place of the list needs a key of its own. */
export type PaginationRangeItem = number | "start-ellipsis" | "end-ellipsis";

/** The whole numbers from one to the other, both included. */
const range = (from: number, to: number): number[] => {
  const out: number[] = [];
  for (let i = from; i <= to; i++) out.push(i);
  return out;
};

/** Makes a whole number of 0 and more out of a prop, or takes the default for `NaN` and `Infinity`. */
const wholeOr = (value: number, otherwise: number): number =>
  Number.isFinite(value) ? Math.max(0, Math.floor(value)) : otherwise;

/** The page as a whole number from 1 to `total`, and 1 for `NaN`. */
export const clampPage = (page: number, total: number): number =>
  Math.min(Math.max(1, Number.isFinite(page) ? Math.floor(page) : 1), Math.max(1, total));

/**
 * The pages to show: `boundaries` at each end, `siblings` around `page`, and a gap where two or more pages are left out. For one
 * `total` there are always as many places, so nothing jumps when the page changes.
 */
export function paginationRange(
  page: number,
  total: number,
  siblings = 1,
  boundaries = 1,
): PaginationRangeItem[] {
  const last = wholeOr(total, 0);
  if (last <= 0) return [];
  const around = wholeOr(siblings, 1);
  const ends = wholeOr(boundaries, 1);
  const current = clampPage(page, last);

  const start = range(1, Math.min(ends, last));
  const end = range(Math.max(last - ends + 1, ends + 1), last);
  // Near an end the middle does not get shorter, it stops there.
  const from = Math.max(Math.min(current - around, last - ends - around * 2 - 1), ends + 2);
  const to = Math.min(
    Math.max(current + around, ends + around * 2 + 2),
    end.length > 0 ? end[0]! - 2 : last - 1,
  );

  const out: PaginationRangeItem[] = [...start];
  if (from > ends + 2) out.push("start-ellipsis");
  else if (ends + 1 < last - ends) out.push(ends + 1);
  out.push(...range(from, to));
  if (to < last - ends - 1) out.push("end-ellipsis");
  else if (last - ends > ends) out.push(last - ends);
  out.push(...end);
  return out;
}

/** Whether the numbers need more room: four digits, or more than the seven usual places. */
export const isLongRow = (total: number, siblings?: number, boundaries?: number): boolean =>
  total > 999 || paginationRange(1, total, siblings, boundaries).length > 7;

/** The places of a wide and of a narrow pagination, which are in the markup together. */
export interface PaginationPlaces {
  /** The places of both rows, in the order they stand in. */
  all: PaginationRangeItem[];
  /** The places that show where there is room for seven. */
  wide: PaginationRangeItem[];
  /** The places that show in little room: no siblings, one page at each end. */
  narrow: PaginationRangeItem[];
}

/** Works out both rows for a page, and one order for the places of both. */
export function paginationPlaces(
  page: number,
  total: number,
  siblings?: number,
  boundaries = 1,
): PaginationPlaces {
  const wide = paginationRange(page, total, siblings, boundaries);
  const narrow = paginationRange(page, total, 0, Math.min(1, boundaries));
  /** Where a place stands. A gap is beside the page at its end, also where the other row has numbers instead. */
  const position = (item: PaginationRangeItem): number => {
    if (typeof item === "number") return item;
    const row = wide.includes(item) ? wide : narrow;
    const at = row.indexOf(item);
    if (item === "start-ellipsis") return ((row[at - 1] as number) ?? 0) + 0.5;
    return ((row[at + 1] as number) ?? total + 1) - 0.5;
  };
  const all = [...wide, ...narrow.filter((item) => !wide.includes(item))].sort(
    (a, b) => position(a) - position(b),
  );
  return { all, wide, narrow };
}

/** The row a place belongs to, `undefined` when it is in both. */
export const onlyIn = (
  { wide, narrow }: PaginationPlaces,
  item: PaginationRangeItem,
): "wide" | "narrow" | undefined => {
  if (!narrow.includes(item)) return "wide";
  return wide.includes(item) ? undefined : "narrow";
};
