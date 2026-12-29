import { moveOf, priceLine } from "@rivetjs/cdk/price-ticker";
import { untrack } from "@rivetjs/reactivity";

import type { PriceTickerItem } from "./root-props.ts";
import type { TickerWords } from "./words.ts";

/** What a row shows until the cdk writes. */
export interface FirstRow {
  /** The transform that puts the row at its place. */
  place: string;
  /** The price as it is written. */
  price: string;
  /** The change in percent, as it is written. */
  change: string;
  /** The small line as an SVG path. */
  path: string;
  /** Height of the dot on the newest price, in pixels from the top. */
  y: number;
}

/** Draws all rows once. Returns how to find the one of an item, drawn now when the item came later. */
export function drawFirstRows(
  rows: () => readonly PriceTickerItem[],
  words: TickerWords,
): (item: PriceTickerItem) => FirstRow {
  /** Draws the row of an item at a place, counted from the top. */
  const draw = (item: PriceTickerItem, place: number): FirstRow => {
    const prices = [...(item.history ?? [])];
    if (prices.at(-1) !== item.price) prices.push(item.price);
    return {
      place: `translateY(${place * 100}%)`,
      price: words.price(item.price),
      change: words.change(moveOf(item)),
      ...priceLine(prices),
    };
  };
  const start = new Map(untrack(() => rows().map((item, i) => [item.id, draw(item, i)])));
  /** Finds the place of an item that came after the start. */
  const placeOf = (item: PriceTickerItem): number => rows().findIndex(({ id }) => id === item.id);
  return (item) => untrack(() => start.get(item.id) ?? draw(item, placeOf(item)));
}
