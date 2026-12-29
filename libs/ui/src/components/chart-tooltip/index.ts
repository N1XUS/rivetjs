import {
  ChartTooltipContent,
  ChartTooltipHeader,
  ChartTooltipIndicator,
  ChartTooltipItem,
  ChartTooltipLabel,
  ChartTooltipRoot,
  ChartTooltipValue,
} from "./chart-tooltip.tsx";
import type {
  ChartTooltipContentProps,
  ChartTooltipIndicatorProps,
  ChartTooltipPayloadEntry,
  ChartTooltipRootProps,
} from "./chart-tooltip.tsx";

/** The card that a chart shows for one point, for a `tooltip` of your own. */
export const ChartTooltip = Object.assign(ChartTooltipRoot, {
  Root: ChartTooltipRoot,
  Header: ChartTooltipHeader,
  Item: ChartTooltipItem,
  Indicator: ChartTooltipIndicator,
  Label: ChartTooltipLabel,
  Value: ChartTooltipValue,
  Content: ChartTooltipContent,
});

/** The props of all parts by name, such as `ChartTooltip["ContentProps"]`. */
export type ChartTooltip = {
  Props: ChartTooltipRootProps;
  RootProps: ChartTooltipRootProps;
  IndicatorProps: ChartTooltipIndicatorProps;
  ContentProps: ChartTooltipContentProps;
  /** One series at the point: its name, value and color. */
  PayloadEntry: ChartTooltipPayloadEntry;
};

export {
  ChartTooltipRoot,
  ChartTooltipHeader,
  ChartTooltipItem,
  ChartTooltipIndicator,
  ChartTooltipLabel,
  ChartTooltipValue,
  ChartTooltipContent,
  ChartTooltipContext,
} from "./chart-tooltip.tsx";
export type {
  ChartTooltipRootProps,
  ChartTooltipRootProps as ChartTooltipProps,
  ChartTooltipIndicatorProps,
  ChartTooltipContentProps,
  ChartTooltipPayloadEntry,
} from "./chart-tooltip.tsx";

export { chartTooltipVariants } from "../../../styles/src/components/chart-tooltip/index.ts";

export type { ChartTooltipVariants } from "../../../styles/src/components/chart-tooltip/index.ts";
