import type { BookOrder } from "@rivetjs/cdk/order-book";
import { untrack } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { orderBookVariants } from "../../../styles/src/components/order-book/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useBook } from "./context.ts";

const SLOTS = orderBookVariants();

/** What the function child of `OrderBook.Middle` gets. */
export interface OrderBookMiddleState {
  /** The price between the best ones, as it is written. */
  price: () => string;
  /** The distance between the best prices, as it is written. */
  gap: () => string;
  /** The marked order, `null` when there is none. */
  order: () => BookOrder | null;
}

/** Props of the line between the sides. */
export interface OrderBookMiddleProps extends ElementProps<"div"> {
  /** What stands between the sides. @default MiddlePrice and MiddleWords */
  children?: PartChildren<OrderBookMiddleState>;
}

/** The line between the sides: the price in the middle and what the marked order comes to. */
export const OrderBookMiddle = (props: OrderBookMiddleProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref", "style"]);
  const { book, levels, rowHeight, writer } = useBook("OrderBook.Middle");
  return (
    <div
      role="row"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.middle, local.class)}
      style={{ top: `${levels * rowHeight()}px`, ...styleOf(local.style) }}
    >
      {local.children === undefined ? (
        <>
          <span role="cell">
            <OrderBookMiddlePrice />
          </span>
          <OrderBookMiddleWords role="cell" />
        </>
      ) : (
        <div class={SLOTS.middleContent()} role="cell">
          {renderChildren(local.children, {
            price: () => writer.price(book.middle()),
            gap: () => writer.price(book.gap()),
            order: book.order,
          } satisfies OrderBookMiddleState)}
        </div>
      )}
    </div>
  );
};

/** Props of the middle price. The book writes it, so it takes no children. */
export interface OrderBookMiddlePriceProps extends ElementProps<"span"> {}

/** Shows the price between the best ones. Its digits roll when it changes. */
export const OrderBookMiddlePrice = (props: OrderBookMiddlePriceProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref"]);
  const { book, writer } = useBook("OrderBook.MiddlePrice");
  return (
    <span {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.now, local.class)} data-book-middle="">
      {untrack(() => writer.price(book.middle()))}
    </span>
  );
};

/** Props of the words in the middle. The book writes them, so they take no children. */
export interface OrderBookMiddleWordsProps extends ElementProps<"span"> {}

/** Says `labels.gap`, or `labels.buy` and `labels.sell` while an order is marked. */
export const OrderBookMiddleWords = (props: OrderBookMiddleWordsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref"]);
  const { words } = useBook("OrderBook.MiddleWords");
  return (
    <span {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.words, local.class)} data-book-words="">
      {untrack(words)}
    </span>
  );
};
