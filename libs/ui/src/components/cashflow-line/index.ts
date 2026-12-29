import { CashflowLineField } from "./field.tsx";
import type { CashflowLineFieldProps } from "./field.tsx";
import { CashflowLineHead, CashflowLineHeadline, CashflowLineLowest } from "./head.tsx";
import type { CashflowLineHeadlineProps, CashflowLineHeadProps, CashflowLineLowestProps } from "./head.tsx";
import { CashflowLineCoin, CashflowLineItem, CashflowLineItems } from "./items.tsx";
import type { CashflowLineCoinProps, CashflowLineItemProps, CashflowLineItemsProps } from "./items.tsx";
import type { CashflowLineRootProps } from "./root-props.ts";
import { CashflowLineRoot } from "./root.tsx";
import { CashflowLineTicks } from "./ticks.tsx";
import type { CashflowLineTicksProps } from "./ticks.tsx";
import { CashflowLineTip } from "./tip.tsx";
import type { CashflowLineTipProps } from "./tip.tsx";

/** The line of a month with its bills, which are dragged to another day. */
export const CashflowLine = Object.assign(CashflowLineRoot, {
  Root: CashflowLineRoot,
  Head: CashflowLineHead,
  Headline: CashflowLineHeadline,
  Lowest: CashflowLineLowest,
  Field: CashflowLineField,
  Items: CashflowLineItems,
  Item: CashflowLineItem,
  Coin: CashflowLineCoin,
  Ticks: CashflowLineTicks,
  Tip: CashflowLineTip,
});

/** The props of all parts by name, such as `CashflowLine["RootProps"]`. */
export type CashflowLine = {
  Props: CashflowLineRootProps;
  RootProps: CashflowLineRootProps;
  HeadProps: CashflowLineHeadProps;
  HeadlineProps: CashflowLineHeadlineProps;
  LowestProps: CashflowLineLowestProps;
  FieldProps: CashflowLineFieldProps;
  ItemsProps: CashflowLineItemsProps;
  ItemProps: CashflowLineItemProps;
  CoinProps: CashflowLineCoinProps;
  TicksProps: CashflowLineTicksProps;
  TipProps: CashflowLineTipProps;
};

export { cashflowLineVariants } from "../../../styles/src/components/cashflow-line/index.ts";
export type { CashflowLineVariants } from "../../../styles/src/components/cashflow-line/index.ts";
export { useCashflowLine } from "./context.ts";
export type { CashflowLineState } from "./context.ts";
export * from "./field.tsx";
export * from "./head.tsx";
export * from "./items.tsx";
export type { CashflowLineLabels } from "./labels.ts";
export type {
  CashflowItem,
  CashflowLinePlan,
  CashflowLineRootProps,
  CashflowLineRootProps as CashflowLineProps,
} from "./root-props.ts";
export * from "./root.tsx";
export * from "./ticks.tsx";
export * from "./tip.tsx";
