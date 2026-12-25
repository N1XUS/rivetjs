import { RadialDialRoot } from "./radial-dial.tsx";
import type { RadialDialRootProps } from "./radial-dial.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const RadialDial = Object.assign(RadialDialRoot, {
  Root: RadialDialRoot,
});

export type RadialDial = {
  Props: RadialDialRootProps;
  RootProps: RadialDialRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { RadialDialRoot } from "./radial-dial.tsx";
export type { RadialDialRootProps, RadialDialRootProps as RadialDialProps } from "./radial-dial.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { radialDialVariants } from "../../../styles/src/components/radial-dial/index.ts";

export type { RadialDialVariants } from "../../../styles/src/components/radial-dial/index.ts";
