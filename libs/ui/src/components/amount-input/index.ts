import { AmountInputRoot } from "./amount-input.tsx";
import type { AmountInputRootProps } from "./amount-input.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const AmountInput = Object.assign(AmountInputRoot, {
  Root: AmountInputRoot,
});

export type AmountInput = {
  Props: AmountInputRootProps;
  RootProps: AmountInputRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { AmountInputRoot } from "./amount-input.tsx";
export type { AmountInputLabels, AmountInputRootProps, AmountInputRootProps as AmountInputProps } from "./amount-input.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { amountInputVariants } from "../../../styles/src/components/amount-input/index.ts";

export type { AmountInputVariants } from "../../../styles/src/components/amount-input/index.ts";
