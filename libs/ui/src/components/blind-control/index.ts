import { BlindControlRoot } from "./blind-control.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const BlindControl = Object.assign(BlindControlRoot, {
  Root: BlindControlRoot,
});

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { BlindControlRoot } from "./blind-control.tsx";

export type { BlindControlLabels, BlindControlRootProps, BlindControlStop } from "./blind-control.tsx";
export type { BlindControlRootProps as BlindControlProps } from "./blind-control.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { blindControlVariants } from "../../../styles/src/components/blind-control/index.ts";

export type { BlindControlVariants } from "../../../styles/src/components/blind-control/index.ts";
