import { ScrubChartPlot, ScrubChartPoint, ScrubChartTip } from "./plot.tsx";
import type { ScrubChartPlotProps, ScrubChartPointProps, ScrubChartTipProps } from "./plot.tsx";
import {
  ScrubChartChange,
  ScrubChartDetails,
  ScrubChartLabel,
  ScrubChartReadout,
  ScrubChartValue,
} from "./readout.tsx";
import type {
  ScrubChartChangeProps,
  ScrubChartDetailsProps,
  ScrubChartLabelProps,
  ScrubChartReadoutProps,
  ScrubChartValueProps,
} from "./readout.tsx";
import { ScrubChartRoot } from "./root.tsx";
import type { ScrubChartRootProps } from "./root.tsx";

/** One line that is read by dragging along it. Two fingers compare two points. */
export const ScrubChart = Object.assign(ScrubChartRoot, {
  Root: ScrubChartRoot,
  Readout: ScrubChartReadout,
  Value: ScrubChartValue,
  Details: ScrubChartDetails,
  Change: ScrubChartChange,
  Label: ScrubChartLabel,
  Plot: ScrubChartPlot,
  Point: ScrubChartPoint,
  Tip: ScrubChartTip,
});

/** The props of all parts by name, such as `ScrubChart["RootProps"]`. */
export type ScrubChart = {
  Props: ScrubChartRootProps;
  RootProps: ScrubChartRootProps;
  ReadoutProps: ScrubChartReadoutProps;
  ValueProps: ScrubChartValueProps;
  DetailsProps: ScrubChartDetailsProps;
  ChangeProps: ScrubChartChangeProps;
  LabelProps: ScrubChartLabelProps;
  PlotProps: ScrubChartPlotProps;
  PointProps: ScrubChartPointProps;
  TipProps: ScrubChartTipProps;
};

export type { ScrubReading } from "@rivetjs/cdk/scrub-chart";
export { scrubChartVariants } from "../../../styles/src/components/scrub-chart/index.ts";
export type { ScrubChartVariants } from "../../../styles/src/components/scrub-chart/index.ts";
export { useScrubChart } from "./context.ts";
export type { ScrubChartState, ScrubPoint } from "./context.ts";
export * from "./plot.tsx";
export * from "./readout.tsx";
export * from "./root.tsx";
export type { ScrubChartRootProps as ScrubChartProps } from "./root.tsx";
