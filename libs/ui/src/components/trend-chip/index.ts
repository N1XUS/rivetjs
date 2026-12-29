import {
  TrendChipIndicator,
  TrendChipPrefix,
  TrendChipRoot,
  TrendChipSuffix,
  TrendChipValue,
} from "./trend-chip.tsx";
import type { TrendChipPartProps, TrendChipProps, TrendChipValueProps } from "./trend-chip.tsx";

/** A small chip that says how a figure changed. The parts are for text or an icon around the value. */
export const TrendChip = Object.assign(TrendChipRoot, {
  Root: TrendChipRoot,
  Value: TrendChipValue,
  Prefix: TrendChipPrefix,
  Suffix: TrendChipSuffix,
  Indicator: TrendChipIndicator,
});

/** The props of all parts by name, such as `TrendChip["ValueProps"]`. */
export type TrendChip = {
  Props: TrendChipProps;
  RootProps: TrendChipProps;
  PartProps: TrendChipPartProps;
  ValueProps: TrendChipValueProps;
};

export {
  TrendChipRoot,
  TrendChipValue,
  TrendChipPrefix,
  TrendChipSuffix,
  TrendChipIndicator,
} from "./trend-chip.tsx";
export type {
  TrendChipProps,
  TrendChipProps as TrendChipRootProps,
  TrendChipPartProps,
  TrendChipValueProps,
  TrendDirection,
} from "./trend-chip.tsx";

export { trendChipVariants } from "../../../styles/src/components/trend-chip/index.ts";

export type { TrendChipVariants } from "../../../styles/src/components/trend-chip/index.ts";
