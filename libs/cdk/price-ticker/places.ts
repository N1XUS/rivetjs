import type { TickerRow, TickerRows } from "./rows.ts";
import { sortPrices } from "./sort.ts";
import type { PriceTickerOptions } from "./types.ts";

/** First the numbers, then the places: that long, in milliseconds, a row stays where it is after a new price. */
const ORDER_WAIT = 180;
const OVERTAKE = { stiffness: 120, damping: 19 };

/** The order of the rows, and their way to it. */
export interface TickerPlaces {
  /** Ids from top to bottom, as the rows stand or will stand. */
  readonly order: readonly string[];
  /** Whether rows wait to go to their places. */
  readonly isWaiting: boolean;
  /** Sends every row to its place, or puts it there at once. */
  arrange(isAtOnce: boolean): void;
  /** Lets rows go to their places a little later. Prices that come all the time do not put it off. */
  arrangeSoon(): void;
  /** Arranges the rows when they have waited long enough, unless they are held. */
  step(now: number, isHeld: boolean): void;
}

/** Creates the order, which is the one of the page at the start. */
export function createPlaces(root: HTMLElement, options: PriceTickerOptions, rows: TickerRows): TickerPlaces {
  let order: string[] = [];
  /** When rows go to their places. 0: nothing to do. */
  let arrangeAt = 0;
  /** The order the page has. */
  let told = [...root.querySelectorAll<HTMLElement>("[data-price-row]")]
    .map((row) => row.dataset.priceRow)
    .join("\n");

  /** Tells the app about another order, once all rows have arrived. */
  const tell = (): void => {
    const key = order.join("\n");
    if (key === told || [...rows.all()].some(({ place }) => place.isMoving)) return;
    told = key;
    options.onOrder?.(order);
  };
  /** Lets a row glide to its place. Who overtakes passes above. */
  const moveTo = ({ element, place }: TickerRow, from: number, to: number): void => {
    element.style.zIndex = to < from ? "1" : "";
    place.to(to, {
      ...OVERTAKE,
      onRest() {
        element.style.zIndex = "";
        tell();
      },
    });
  };
  const places: TickerPlaces = {
    get order() {
      return order;
    },
    get isWaiting() {
      return arrangeAt > 0;
    },
    arrange(isAtOnce) {
      arrangeAt = 0;
      order = sortPrices(options.items, options.sort, order);
      order.forEach((id, i) => {
        const row = rows.find(id);
        if (!row || row.at === i) return;
        const from = row.at;
        row.at = i;
        if (from < 0 || isAtOnce) row.place.set(i);
        else moveTo(row, from, i);
      });
      tell();
    },
    arrangeSoon() {
      arrangeAt ||= performance.now() + ORDER_WAIT;
    },
    step(now, isHeld) {
      if (!arrangeAt || now < arrangeAt) return;
      arrangeAt = 0;
      if (!isHeld) places.arrange(false);
    },
  };
  return places;
}
