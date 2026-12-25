import { CurrencySwapRoot } from "./currency-swap.tsx";
import type { CurrencySwapRootProps } from "./currency-swap.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const CurrencySwap = Object.assign(CurrencySwapRoot, {
  Root: CurrencySwapRoot,
});

export type CurrencySwap = {
  Props: CurrencySwapRootProps;
  RootProps: CurrencySwapRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { CurrencySwapRoot } from "./currency-swap.tsx";
export type { CurrencySwapLabels, CurrencySwapRootProps, CurrencySwapRootProps as CurrencySwapProps, CurrencySwapValue } from "./currency-swap.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { currencySwapVariants } from "../../../styles/src/components/currency-swap/index.ts";

export type { CurrencySwapVariants } from "../../../styles/src/components/currency-swap/index.ts";
