import { MoneyPotsRoot } from "./money-pots.tsx";
import type { MoneyPotsRootProps } from "./money-pots.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const MoneyPots = Object.assign(MoneyPotsRoot, {
  Root: MoneyPotsRoot,
});

export type MoneyPots = {
  Props: MoneyPotsRootProps;
  RootProps: MoneyPotsRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { MoneyPotsRoot } from "./money-pots.tsx";
export type { MoneyPot, MoneyPotsLabels, MoneyPotsRootProps, MoneyPotsRootProps as MoneyPotsProps } from "./money-pots.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { moneyPotsVariants } from "../../../styles/src/components/money-pots/index.ts";

export type { MoneyPotsVariants } from "../../../styles/src/components/money-pots/index.ts";
