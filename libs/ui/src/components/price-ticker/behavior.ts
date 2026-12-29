import { decimalSign } from "@rivetjs/cdk/money";
import { attachPriceTicker } from "@rivetjs/cdk/price-ticker";
import type { PriceTickerController, PriceTickerOptions } from "@rivetjs/cdk/price-ticker";
import { untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import type { OwnProps, PriceTickerItem } from "./root-props.ts";
import type { TickerWords } from "./words.ts";

/** The price and the open that stand in a row now. */
export type ShownPrice = readonly [price: number, open: number];

/** What the root holds and the cdk reads or writes. */
interface BehaviorSource {
  /** Writes prices in the language of the app. */
  words: TickerWords;
  /** Whether the prices are stopped now. */
  isPaused: () => boolean;
  /** Rows as they stand in the page, by id. */
  order: Signal<readonly string[]>;
  /** Rows as they are seen, by id. */
  seen: Signal<readonly string[]>;
  /** What stands in the rows now, for content an app draws. */
  shown: Signal<Readonly<Record<string, ShownPrice>>>;
}

/** The cdk on the list. It is attached when the list is seen. */
export interface TickerBehavior {
  /** Takes the element of the list, which may be another one later. */
  setList: (element: HTMLElement) => void;
  /** Hands on new prices. Reads every prop that changes what is written. */
  update: () => void;
  /** Lets go of the list, if it was ever attached. */
  destroy: () => void;
}

/** Finds the price and the open of every item, by id. */
export const pricesOf = (items: readonly PriceTickerItem[]): Record<string, ShownPrice> =>
  Object.fromEntries(items.map(({ id, price, open }) => [id, [price, open] as const]));

/** Joins the cdk with the props of the app and the signals the rows read. */
export function createBehavior(props: OwnProps, source: BehaviorSource): TickerBehavior {
  const { words, isPaused, order, seen, shown } = source;
  let list: HTMLElement | undefined;
  let ticker: PriceTickerController | undefined;
  /** Stops hearing the focus that leaves the list. */
  let stopWatching: (() => void) | undefined;

  /** Puts the rows of the page in the order they are seen, unless the focus is among them: moving a row would take it away. */
  const settleOrder = (element: HTMLElement): void => {
    const ids = untrack(seen);
    if (ids === untrack(order) || element.contains(element.ownerDocument.activeElement)) return;
    order.set(ids);
  };
  /** Catches up with the order once the focus has left the list. */
  const watchFocus = (element: HTMLElement): (() => void) => {
    const onLeave = ({ relatedTarget }: FocusEvent): void => {
      if (!element.contains(relatedTarget as Node | null)) settleOrder(element);
    };
    element.addEventListener("focusout", onLeave);
    return () => element.removeEventListener("focusout", onLeave);
  };
  /** Creates the options for one list. */
  const optionsFor = (element: HTMLElement): PriceTickerOptions => {
    const options: PriceTickerOptions = {
      get items() {
        return untrack(() => props.items);
      },
      get sort() {
        return untrack(() => props.sort);
      },
      get every() {
        return untrack(() => props.every);
      },
      get isPaused() {
        return untrack(isPaused);
      },
      get decimal() {
        return untrack(() => decimalSign(words.locale()));
      },
      history: (id) => untrack(() => props.items.find((item) => item.id === id)?.history),
      format: (price) => untrack(() => words.price(price)),
      formatChange: (share) => untrack(() => words.change(share)),
      onPrices() {
        // Nothing was different while it was attached.
        if (ticker) shown.set(pricesOf(untrack(() => props.items)));
      },
      onOrder(ids) {
        seen.set([...ids]);
        settleOrder(element);
      },
    };
    return options;
  };
  /** Attaches the cdk, unless that has been done or there is no list. */
  const attach = (): PriceTickerController | undefined =>
    untrack(() => {
      if (!list) return undefined;
      stopWatching ??= watchFocus(list);
      return (ticker ??= attachPriceTicker(list, optionsFor(list)));
    });
  const behavior: TickerBehavior = {
    setList: (element) => void (list = element),
    update() {
      const { currency, digits, items, sort } = props;
      void [items, sort, digits, currency, words.locale(), isPaused()];
      // Once before the first change: rows that read it are ours before their digits are cut up.
      if (!ticker) shown.set({ ...untrack(shown) });
      attach()?.refresh();
    },
    destroy() {
      stopWatching?.();
      ticker?.destroy();
    },
  };
  return behavior;
}
