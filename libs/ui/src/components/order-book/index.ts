import { OrderBookRoot } from "./order-book.tsx";
import type { OrderBookRootProps } from "./order-book.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const OrderBook = Object.assign(OrderBookRoot, {
  Root: OrderBookRoot,
});

export type OrderBook = {
  Props: OrderBookRootProps;
  RootProps: OrderBookRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { OrderBookRoot } from "./order-book.tsx";
export type { BookLevel, BookOrder, OrderBookLabels, OrderBookRootProps, OrderBookRootProps as OrderBookProps } from "./order-book.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { orderBookVariants } from "../../../styles/src/components/order-book/index.ts";

export type { OrderBookVariants } from "../../../styles/src/components/order-book/index.ts";
