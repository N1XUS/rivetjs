import { ClimateDialRoot } from "./climate-dial.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const ClimateDial = Object.assign(ClimateDialRoot, {
  Root: ClimateDialRoot,
});

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { ClimateDialRoot } from "./climate-dial.tsx";

export type { ClimateDialLabels, ClimateDialRootProps, ClimateDialStep } from "./climate-dial.tsx";
export type { ClimateDialRootProps as ClimateDialProps } from "./climate-dial.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { climateDialVariants } from "../../../styles/src/components/climate-dial/index.ts";

export type { ClimateDialVariants } from "../../../styles/src/components/climate-dial/index.ts";
