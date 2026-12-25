// Rivet addition (no HeroUI v3.2.6 counterpart): change indicator (icon + colour by direction); feature set inspired by
// commercial UI kits' public TrendChip docs, independent implementation (see `trend-chip.tsx`).
import { TrendChipIndicator, TrendChipPrefix, TrendChipRoot, TrendChipSuffix, TrendChipValue } from "./trend-chip.tsx";
import type { TrendChipPartProps, TrendChipProps, TrendChipValueProps } from "./trend-chip.tsx";

export const TrendChip = Object.assign(TrendChipRoot, {
  Root: TrendChipRoot,
  Value: TrendChipValue,
  Prefix: TrendChipPrefix,
  Suffix: TrendChipSuffix,
  Indicator: TrendChipIndicator,
});

export type TrendChip = { Props: TrendChipProps; RootProps: TrendChipProps; PartProps: TrendChipPartProps; ValueProps: TrendChipValueProps };

export { TrendChipRoot, TrendChipValue, TrendChipPrefix, TrendChipSuffix, TrendChipIndicator } from "./trend-chip.tsx";
export type { TrendChipProps, TrendChipProps as TrendChipRootProps, TrendChipPartProps, TrendChipValueProps, TrendDirection } from "./trend-chip.tsx";

export { trendChipVariants } from "../../../styles/src/components/trend-chip/index.ts";

export type { TrendChipVariants } from "../../../styles/src/components/trend-chip/index.ts";
