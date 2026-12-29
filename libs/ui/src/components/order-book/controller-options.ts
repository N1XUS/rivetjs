import { decimalSign } from "@rivetjs/cdk/money";
import type { OrderBookOptions } from "@rivetjs/cdk/order-book";
import { untrack } from "@rivetjs/reactivity";

import type { OrderBookContextValue } from "./context.ts";
import type { OrderBookRootProps } from "./root.tsx";

/** What the root holds and the controller reads or writes. */
interface ControllerSources extends Pick<
  OrderBookContextValue,
  "writer" | "levels" | "rowHeight" | "middleHeight"
> {
  /** The live props of the root, read at the moment they are needed. */
  props: Pick<OrderBookRootProps, "asks" | "bids" | "isSilent" | "onOrderChange" | "onPick" | "order">;
  /** Tells whether the book stands still. */
  isPaused: () => boolean;
  /** Takes the list of rows while `OrderBook.Levels` draws them, otherwise nothing. */
  onRows: OrderBookOptions["onRows"];
  /** Stores what stands between the sides, for the parts to read. */
  onView: OrderBookOptions["onView"];
}

/** Connects the controller to the props of the root. It reads them on its own frames, so nothing may track them. */
export function createControllerOptions(sources: ControllerSources): OrderBookOptions {
  const { props, writer, levels, rowHeight, middleHeight, isPaused, onRows, onView } = sources;
  const options: OrderBookOptions = {
    levels,
    onRows,
    onView,
    get asks() {
      return untrack(() => props.asks);
    },
    get bids() {
      return untrack(() => props.bids);
    },
    get order() {
      return untrack(() => props.order);
    },
    get isPaused() {
      return untrack(isPaused);
    },
    get isSilent() {
      return untrack(() => props.isSilent);
    },
    get decimal() {
      return untrack(() => decimalSign(writer.locale()));
    },
    get row() {
      return untrack(rowHeight);
    },
    get middle() {
      return untrack(middleHeight);
    },
    format: (value) => untrack(() => writer.price(value)),
    formatAmount: (value) => untrack(() => writer.amount(value)),
    words: (order, gap) => untrack(() => writer.words(order, gap)),
    onOrder: (order) => props.onOrderChange?.(order),
    onPick: (order) => props.onPick?.(order),
  };
  return options;
}
