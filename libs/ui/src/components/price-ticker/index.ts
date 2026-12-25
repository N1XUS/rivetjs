import { PriceTickerRoot } from "./price-ticker.tsx";
import type { PriceTickerRootProps } from "./price-ticker.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const PriceTicker = Object.assign(PriceTickerRoot, {
  Root: PriceTickerRoot,
});

export type PriceTicker = {
  Props: PriceTickerRootProps;
  RootProps: PriceTickerRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { PriceTickerRoot } from "./price-ticker.tsx";
export type { PriceTickerItem, PriceTickerLabels, PriceTickerRootProps, PriceTickerRootProps as PriceTickerProps } from "./price-ticker.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { priceTickerVariants } from "../../../styles/src/components/price-ticker/index.ts";

export type { PriceTickerVariants } from "../../../styles/src/components/price-ticker/index.ts";
