import type { BookRow, BookSide } from "@rivetjs/cdk/order-book";
import { untrack } from "@rivetjs/reactivity";
import { bindRef, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { orderBookVariants } from "../../../styles/src/components/order-book/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { keptStyle } from "../../utils/kept-style.ts";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { RowContext, useBook, useRow } from "./context.ts";

const SLOTS = orderBookVariants();

/** What the function child of `OrderBook.Row` gets. */
export interface OrderBookRowState {
  /** Its numbers; `total` is what there is up to here. */
  row: () => BookRow;
  /** The price as it is written. */
  price: () => string;
  /** What waits at this level, as it is written. */
  amount: () => string;
  /** What there is from the best price up to here, as it is written. */
  total: () => string;
  /** `total` as a part of the deeper side, 0 to 1. */
  share: () => number;
  /** Tells whether the marked order takes this level. */
  isReached: () => boolean;
  /** Keeps the order that goes down to this level, or lets it go again. */
  pick: () => void;
  /** Draws our bar, price and amount. */
  defaultChildren: () => Content;
}

/** Props of one level of the book. */
export interface OrderBookRowProps extends ElementProps<"div"> {
  /** The level it shows, from the function child of `Levels`. */
  row: BookRow;
  /** What stands in it needs `role="cell"`. A button in it is pressed and marks nothing. @default RowBar, RowPrice, RowAmount */
  children?: PartChildren<OrderBookRowState>;
}

/** One level: a price and what waits there. After the first picture the cdk places it and writes its numbers. */
export const OrderBookRow = (props: OrderBookRowProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref", "row", "style"]);
  const { attach, levels, middleHeight, rowHeight, wake, writer } = useBook("OrderBook.Row");
  const element = createRef<HTMLDivElement>();
  /** The level of this moment: `Levels` hands over new numbers. */
  const row = (): BookRow => local.row;
  const first = untrack(row);
  const top = untrack(() => {
    if (first.side === "ask") return (levels - 1 - first.index) * rowHeight();
    return levels * rowHeight() + middleHeight() + first.index * rowHeight();
  });
  /** The side never changes. Reading `wake` with it takes a row of the server over before the cdk writes into it. */
  const side = (): BookSide => {
    wake();
    return first.side;
  };
  return (
    <div
      role="row"
      data-slot="order-book-row"
      {...rest}
      ref={(node) => {
        bindRef(node, element as never);
        bindRef(node, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.row, local.class)}
      data-book-level={first.key}
      data-reached={first.isReached ? "" : undefined}
      data-side={side()}
      style={{ ...styleOf(local.style), ...keptStyle(element(), { transform: `translateY(${top}px)` }) }}
    >
      <Provider token={RowContext} value={row}>
        {local.children === undefined ? (
          <RowFace />
        ) : (
          renderChildren(local.children, {
            row,
            price: () => writer.price(row().price),
            amount: () => writer.amount(row().amount),
            total: () => writer.amount(row().total),
            share: () => row().share,
            isReached: () => row().isReached,
            pick: () => attach()?.pick(first.key),
            defaultChildren: () => <RowFace />,
          } satisfies OrderBookRowState)
        )}
      </Provider>
    </div>
  );
};

/** What a row shows when the app draws nothing itself. */
const RowFace = (): JSX.Element => (
  <>
    <OrderBookRowBar />
    <OrderBookRowPrice />
    <OrderBookRowAmount />
  </>
);

/** Props of the length behind a row. The book writes it, so it takes no children. */
export interface OrderBookRowBarProps extends ElementProps<"span"> {}

/** Shows as a length how much there is up to this level. */
export const OrderBookRowBar = (props: OrderBookRowBarProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref"]);
  const { share } = untrack(useRow("OrderBook.RowBar"));
  return (
    <span
      aria-hidden="true"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.bar, local.class)}
      data-book-bar=""
      style={{ transform: `scaleX(${share.toFixed(3)})` }}
    />
  );
};

/** Props of the price in a row. The book writes it, so it takes no children. */
export interface OrderBookRowPriceProps extends ElementProps<"span"> {}

/** Shows the price of the level. */
export const OrderBookRowPrice = (props: OrderBookRowPriceProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref"]);
  const { writer } = useBook("OrderBook.RowPrice");
  const row = useRow("OrderBook.RowPrice");
  return (
    <span
      role="cell"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.price, local.class)}
      data-book-price=""
    >
      {untrack(() => writer.price(row().price))}
    </span>
  );
};

/** Props of the amount in a row. The book writes it, so it takes no children. */
export interface OrderBookRowAmountProps extends ElementProps<"span"> {}

/** Shows how much waits at the level. Its digits roll when it changes now and then. */
export const OrderBookRowAmount = (props: OrderBookRowAmountProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref"]);
  const { writer } = useBook("OrderBook.RowAmount");
  const row = useRow("OrderBook.RowAmount");
  return (
    <span role="cell" {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.amount, local.class)}>
      <span class={SLOTS.number()} data-book-amount="">
        {untrack(() => writer.amount(row().amount))}
      </span>
    </span>
  );
};
