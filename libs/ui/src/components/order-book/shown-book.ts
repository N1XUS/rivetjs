import { bookRows, orderFor } from "@rivetjs/cdk/order-book";
import type { BookOrder, BookView } from "@rivetjs/cdk/order-book";
import { signal, untrack } from "@rivetjs/reactivity";

import { readGiven, writeGiven } from "../../utils/given.ts";
import type { OrderBookContextValue, OrderBookState } from "./context.ts";
import type { OrderBookRootProps } from "./root.tsx";

/** What the parts read about the book, and a way for the controller to change it. */
interface ShownBook extends Pick<OrderBookContextValue, "book" | "firstRows"> {
  /** Stores what the controller shows between the sides. */
  setView: (view: BookView) => void;
}

/** The props that decide what is shown before the controller does. */
type ShownProps = Pick<
  OrderBookRootProps,
  "asks" | "bids" | "defaultPaused" | "isPaused" | "onPausedChange" | "order"
>;

/** What the book shows: from the controller, and worked out from the props as long as there is none. */
export function createShownBook(props: ShownProps, levels: number): ShownBook {
  const ownPaused = signal(untrack(() => props.defaultPaused) ?? false);
  const view = signal<BookView | null>(null);

  /** The best price of the people who sell. */
  const bestAsk = (): number => props.asks[0]?.price ?? 0;
  /** The best price of the people who buy. */
  const bestBid = (): number => props.bids[0]?.price ?? 0;
  /** The order of the form, against the levels on show. */
  const givenOrder = (): BookOrder | null => {
    const given = props.order;
    if (!given || given.amount <= 0) return null;
    const side = given.side === "buy" ? props.asks : props.bids;
    return orderFor(given.side, side.slice(0, levels), given.amount);
  };

  const book: OrderBookState = {
    order() {
      const now = view();
      return now ? now.order : givenOrder();
    },
    middle: () => view()?.middle ?? (bestAsk() + bestBid()) / 2,
    gap: () => view()?.gap ?? bestAsk() - bestBid(),
    isPaused: () => readGiven(props.isPaused) ?? ownPaused(),
    setPaused(next) {
      const given = untrack(() => props.isPaused);
      ownPaused.set(next);
      writeGiven(given, next);
      props.onPausedChange?.(next);
    },
  };
  const shown: ShownBook = {
    book,
    firstRows: () => bookRows(props.asks.slice(0, levels), props.bids.slice(0, levels), book.order()),
    setView(next) {
      view.set(next);
    },
  };
  return shown;
}
