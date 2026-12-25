import { SlideToConfirmRoot } from "./slide-to-confirm.tsx";
import type { SlideToConfirmRootProps } from "./slide-to-confirm.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const SlideToConfirm = Object.assign(SlideToConfirmRoot, {
  Root: SlideToConfirmRoot,
});

export type SlideToConfirm = {
  Props: SlideToConfirmRootProps;
  RootProps: SlideToConfirmRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { SlideToConfirmRoot } from "./slide-to-confirm.tsx";
export type { SlideToConfirmRootProps, SlideToConfirmRootProps as SlideToConfirmProps } from "./slide-to-confirm.tsx";
export type { SlideToConfirmState } from "@rivetjs/cdk/slide-to-confirm";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { slideToConfirmVariants } from "../../../styles/src/components/slide-to-confirm/index.ts";

export type { SlideToConfirmVariants } from "../../../styles/src/components/slide-to-confirm/index.ts";
