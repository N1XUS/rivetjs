import {
  KpiActions,
  KpiBody,
  KpiChart,
  KpiContent,
  KpiDescription,
  KpiFooter,
  KpiHeader,
  KpiIcon,
  KpiProgress,
  KpiRoot,
  KpiSeparator,
  KpiTitle,
  KpiTrend,
  KpiValue,
} from "./kpi.tsx";
import type {
  KpiIconProps,
  KpiPartProps,
  KpiProgressProps,
  KpiRootProps,
  KpiTitleProps,
  KpiValueProps,
} from "./kpi.tsx";
import type { TrendChipProps } from "../trend-chip/trend-chip.tsx";

/** A card with one important figure, its change and a small chart, as on top of a dashboard. */
export const Kpi = Object.assign(KpiRoot, {
  Root: KpiRoot,
  Header: KpiHeader,
  Title: KpiTitle,
  Icon: KpiIcon,
  Body: KpiBody,
  Content: KpiContent,
  Value: KpiValue,
  Trend: KpiTrend,
  Progress: KpiProgress,
  Description: KpiDescription,
  Chart: KpiChart,
  Actions: KpiActions,
  Separator: KpiSeparator,
  Footer: KpiFooter,
});

/** The props of all parts by name, such as `Kpi["ValueProps"]`. */
export type Kpi = {
  Props: KpiRootProps;
  RootProps: KpiRootProps;
  PartProps: KpiPartProps;
  TitleProps: KpiTitleProps;
  ValueProps: KpiValueProps;
  IconProps: KpiIconProps;
  ProgressProps: KpiProgressProps;
  TrendProps: TrendChipProps;
};

export {
  KpiRoot,
  KpiHeader,
  KpiTitle,
  KpiIcon,
  KpiBody,
  KpiContent,
  KpiValue,
  KpiTrend,
  KpiProgress,
  KpiDescription,
  KpiChart,
  KpiActions,
  KpiSeparator,
  KpiFooter,
} from "./kpi.tsx";
export type {
  KpiRootProps,
  KpiRootProps as KpiProps,
  KpiPartProps,
  KpiTitleProps,
  KpiValueProps,
  KpiIconProps,
  KpiProgressProps,
  KpiStatus,
} from "./kpi.tsx";

export { kpiVariants } from "../../../styles/src/components/kpi/index.ts";

export type { KpiVariants } from "../../../styles/src/components/kpi/index.ts";
