import { ScrubChartRoot } from "./scrub-chart.tsx";
import type { ScrubChartRootProps } from "./scrub-chart.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const ScrubChart = Object.assign(ScrubChartRoot, {
  Root: ScrubChartRoot,
});

export type ScrubChart = {
  Props: ScrubChartRootProps;
  RootProps: ScrubChartRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { ScrubChartRoot } from "./scrub-chart.tsx";
export type { ScrubChartRootProps, ScrubChartRootProps as ScrubChartProps, ScrubPoint } from "./scrub-chart.tsx";
export type { ScrubReading } from "@rivetjs/cdk/scrub-chart";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { scrubChartVariants } from "../../../styles/src/components/scrub-chart/index.ts";

export type { ScrubChartVariants } from "../../../styles/src/components/scrub-chart/index.ts";
