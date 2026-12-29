import { OrderBookHead, OrderBookLabel, OrderBookPauseButton } from "./head.tsx";
import type { OrderBookHeadProps, OrderBookLabelProps, OrderBookPauseButtonProps } from "./head.tsx";
import { OrderBookLadder, OrderBookLevels, OrderBookTitles } from "./ladder.tsx";
import type { OrderBookLadderProps, OrderBookLevelsProps, OrderBookTitlesProps } from "./ladder.tsx";
import { OrderBookMiddle, OrderBookMiddlePrice, OrderBookMiddleWords } from "./middle.tsx";
import type {
  OrderBookMiddleProps,
  OrderBookMiddlePriceProps,
  OrderBookMiddleWordsProps,
} from "./middle.tsx";
import { OrderBookRoot } from "./root.tsx";
import type { OrderBookRootProps } from "./root.tsx";
import { OrderBookRow, OrderBookRowAmount, OrderBookRowBar, OrderBookRowPrice } from "./row.tsx";
import type {
  OrderBookRowProps,
  OrderBookRowAmountProps,
  OrderBookRowBarProps,
  OrderBookRowPriceProps,
} from "./row.tsx";

/** The orders on both sides of a price, live, and what an order that deep costs. */
export const OrderBook = Object.assign(OrderBookRoot, {
  Root: OrderBookRoot,
  Head: OrderBookHead,
  Label: OrderBookLabel,
  PauseButton: OrderBookPauseButton,
  Ladder: OrderBookLadder,
  Titles: OrderBookTitles,
  Levels: OrderBookLevels,
  Row: OrderBookRow,
  RowBar: OrderBookRowBar,
  RowPrice: OrderBookRowPrice,
  RowAmount: OrderBookRowAmount,
  Middle: OrderBookMiddle,
  MiddlePrice: OrderBookMiddlePrice,
  MiddleWords: OrderBookMiddleWords,
});

/** The props of all parts by name, such as `OrderBook["RootProps"]`. */
export type OrderBook = {
  Props: OrderBookRootProps;
  RootProps: OrderBookRootProps;
  HeadProps: OrderBookHeadProps;
  LabelProps: OrderBookLabelProps;
  PauseButtonProps: OrderBookPauseButtonProps;
  LadderProps: OrderBookLadderProps;
  TitlesProps: OrderBookTitlesProps;
  LevelsProps: OrderBookLevelsProps;
  RowProps: OrderBookRowProps;
  RowBarProps: OrderBookRowBarProps;
  RowPriceProps: OrderBookRowPriceProps;
  RowAmountProps: OrderBookRowAmountProps;
  MiddleProps: OrderBookMiddleProps;
  MiddlePriceProps: OrderBookMiddlePriceProps;
  MiddleWordsProps: OrderBookMiddleWordsProps;
};

export type { BookLevel, BookOrder, BookRow, BookSide } from "@rivetjs/cdk/order-book";
export { orderBookVariants } from "../../../styles/src/components/order-book/index.ts";
export type { OrderBookVariants } from "../../../styles/src/components/order-book/index.ts";
export { useOrderBook } from "./context.ts";
export type { OrderBookState } from "./context.ts";
export * from "./head.tsx";
export type { OrderBookLabels } from "./labels.ts";
export * from "./ladder.tsx";
export * from "./middle.tsx";
export * from "./root.tsx";
export type { OrderBookRootProps as OrderBookProps } from "./root.tsx";
export * from "./row.tsx";
