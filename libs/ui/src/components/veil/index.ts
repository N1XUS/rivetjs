import { VeilRoot } from "./veil.tsx";
import type { VeilRootProps } from "./veil.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const Veil = Object.assign(VeilRoot, {
  Root: VeilRoot,
});

export type Veil = {
  Props: VeilRootProps;
  RootProps: VeilRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { VeilRoot } from "./veil.tsx";
export type { VeilRootProps, VeilRootProps as VeilProps } from "./veil.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { veilVariants } from "../../../styles/src/components/veil/index.ts";

export type { VeilVariants } from "../../../styles/src/components/veil/index.ts";
