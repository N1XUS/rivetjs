import { CandleChartRoot } from "./candle-chart.tsx";
import type { CandleChartRootProps } from "./candle-chart.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const CandleChart = Object.assign(CandleChartRoot, {
  Root: CandleChartRoot,
});

export type CandleChart = {
  Props: CandleChartRootProps;
  RootProps: CandleChartRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { CandleChartRoot } from "./candle-chart.tsx";
export type { Candle, CandleChartKind, CandleChartLabels, CandleChartRootProps, CandleChartRootProps as CandleChartProps } from "./candle-chart.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { candleChartVariants } from "../../../styles/src/components/candle-chart/index.ts";

export type { CandleChartVariants } from "../../../styles/src/components/candle-chart/index.ts";
