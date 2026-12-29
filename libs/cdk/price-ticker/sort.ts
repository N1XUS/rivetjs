import type { TickerPrice, TickerSort } from "./types.ts";

/** A row overtakes another one only when it is ahead by this share, or two equal ones would change places all the time. */
const AHEAD = 0.0002;

/** How far the price is from where it opened, as a share: 0.018 is 1.8 %. */
export const moveOf = ({ price, open }: Pick<TickerPrice, "price" | "open">): number =>
  open ? price / open - 1 : 0;

/** Lets rows overtake their neighbours, one by one. A small difference moves nobody. */
function overtake(all: TickerPrice[]): void {
  for (let i = 1; i < all.length; i++) {
    for (let j = i; j > 0 && moveOf(all[j]!) > moveOf(all[j - 1]!) + AHEAD; j--) {
      [all[j - 1], all[j]] = [all[j]!, all[j - 1]!];
    }
  }
}

/** Sorts by what rose most. It starts from the order there is now, unless a row is new. */
function sortByMove(all: TickerPrice[], before: readonly string[]): void {
  const place = new Map(before.map((id, i) => [id, i]));
  all.sort((a, b) => (place.get(a.id) ?? Infinity) - (place.get(b.id) ?? Infinity) || 0);
  if (all.every(({ id }) => place.has(id))) overtake(all);
  else all.sort((a, b) => moveOf(b) - moveOf(a));
}

/** Finds the ids from top to bottom. `before` is the order there is now. */
export function sortPrices(
  items: readonly TickerPrice[],
  sort: TickerSort = "given",
  before: readonly string[] = [],
): string[] {
  const all = [...items];
  if (sort === "name") all.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "move") sortByMove(all, before);
  return all.map(({ id }) => id);
}
