import { CurrencySwapAmount } from "./amount.tsx";
import type { CurrencySwapAmountProps } from "./amount.tsx";
import { CurrencySwapCoin, CurrencySwapCurrency } from "./currency.tsx";
import type { CurrencySwapCoinProps, CurrencySwapCurrencyProps } from "./currency.tsx";
import { CurrencySwapHold } from "./hold.tsx";
import type { CurrencySwapHoldProps } from "./hold.tsx";
import { CurrencySwapPick, CurrencySwapPicks } from "./picks.tsx";
import type { CurrencySwapPickProps, CurrencySwapPicksProps } from "./picks.tsx";
import { CurrencySwapQuote, CurrencySwapRate, CurrencySwapTrend } from "./rate.tsx";
import type { CurrencySwapQuoteProps, CurrencySwapRateProps, CurrencySwapTrendProps } from "./rate.tsx";
import { CurrencySwapRoot } from "./root.tsx";
import type { CurrencySwapRootProps } from "./root.tsx";
import { CurrencySwapSide, CurrencySwapSideLabel, CurrencySwapSides } from "./sides.tsx";
import type { CurrencySwapSideLabelProps, CurrencySwapSideProps, CurrencySwapSidesProps } from "./sides.tsx";
import { CurrencySwapTurn } from "./turn.tsx";
import type { CurrencySwapTurnProps } from "./turn.tsx";

/** An amount in two currencies that can change places. */
export const CurrencySwap = Object.assign(CurrencySwapRoot, {
  Root: CurrencySwapRoot,
  Sides: CurrencySwapSides,
  Side: CurrencySwapSide,
  SideLabel: CurrencySwapSideLabel,
  Currency: CurrencySwapCurrency,
  Coin: CurrencySwapCoin,
  Amount: CurrencySwapAmount,
  Turn: CurrencySwapTurn,
  Rate: CurrencySwapRate,
  Quote: CurrencySwapQuote,
  Hold: CurrencySwapHold,
  Trend: CurrencySwapTrend,
  Picks: CurrencySwapPicks,
  Pick: CurrencySwapPick,
});

/** The props of all parts by name, such as `CurrencySwap["RootProps"]`. */
export type CurrencySwap = {
  Props: CurrencySwapRootProps;
  RootProps: CurrencySwapRootProps;
  SidesProps: CurrencySwapSidesProps;
  SideProps: CurrencySwapSideProps;
  SideLabelProps: CurrencySwapSideLabelProps;
  CurrencyProps: CurrencySwapCurrencyProps;
  CoinProps: CurrencySwapCoinProps;
  AmountProps: CurrencySwapAmountProps;
  TurnProps: CurrencySwapTurnProps;
  RateProps: CurrencySwapRateProps;
  QuoteProps: CurrencySwapQuoteProps;
  HoldProps: CurrencySwapHoldProps;
  TrendProps: CurrencySwapTrendProps;
  PicksProps: CurrencySwapPicksProps;
  PickProps: CurrencySwapPickProps;
};

export type { CurrencySwapValue } from "@rivetjs/cdk/currency-swap";
export { currencySwapVariants } from "../../../styles/src/components/currency-swap/index.ts";
export type { CurrencySwapVariants } from "../../../styles/src/components/currency-swap/index.ts";
export * from "./amount.tsx";
export { useCurrencySwap } from "./context.ts";
export type { CurrencySwapState } from "./context.ts";
export * from "./currency.tsx";
export * from "./hold.tsx";
export type { CurrencySwapLabels } from "./labels.ts";
export * from "./picks.tsx";
export * from "./rate.tsx";
export * from "./root.tsx";
export type { CurrencySwapRootProps as CurrencySwapProps } from "./root.tsx";
export type { CurrencySideState } from "./side-context.ts";
export * from "./sides.tsx";
export * from "./turn.tsx";
