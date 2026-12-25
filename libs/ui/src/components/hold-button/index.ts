import { HoldButtonRoot } from "./hold-button.tsx";
import type { HoldButtonRootProps } from "./hold-button.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const HoldButton = Object.assign(HoldButtonRoot, {
  Root: HoldButtonRoot,
});

export type HoldButton = {
  Props: HoldButtonRootProps;
  RootProps: HoldButtonRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { HoldButtonRoot } from "./hold-button.tsx";
export type { HoldButtonRootProps, HoldButtonRootProps as HoldButtonProps } from "./hold-button.tsx";
export type { HoldButtonState } from "@rivetjs/cdk/hold-button";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { holdButtonVariants } from "../../../styles/src/components/hold-button/index.ts";

export type { HoldButtonVariants } from "../../../styles/src/components/hold-button/index.ts";
