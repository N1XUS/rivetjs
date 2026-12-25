import { TextSwapRoot } from "./text-swap.tsx";
import type { TextSwapRootProps } from "./text-swap.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const TextSwap = Object.assign(TextSwapRoot, {
  Root: TextSwapRoot,
});

export type TextSwap = {
  Props: TextSwapRootProps;
  RootProps: TextSwapRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { TextSwapRoot } from "./text-swap.tsx";
export type { TextSwapRootProps, TextSwapRootProps as TextSwapProps } from "./text-swap.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { textSwapVariants } from "../../../styles/src/components/text-swap/index.ts";

export type { TextSwapVariants } from "../../../styles/src/components/text-swap/index.ts";
