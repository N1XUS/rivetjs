import { KpiGroupRoot, KpiGroupSeparator } from "./kpi-group.tsx";
import type { KpiGroupRootProps, KpiGroupSeparatorProps } from "./kpi-group.tsx";

/** One surface for several `Kpi` cards, side by side or one below the other. */
export const KpiGroup = Object.assign(KpiGroupRoot, {
  Root: KpiGroupRoot,
  Separator: KpiGroupSeparator,
});

/** The props of all parts by name, such as `KpiGroup["SeparatorProps"]`. */
export type KpiGroup = {
  Props: KpiGroupRootProps;
  RootProps: KpiGroupRootProps;
  SeparatorProps: KpiGroupSeparatorProps;
};

export { KpiGroupRoot, KpiGroupSeparator } from "./kpi-group.tsx";
export type {
  KpiGroupRootProps,
  KpiGroupRootProps as KpiGroupProps,
  KpiGroupSeparatorProps,
} from "./kpi-group.tsx";

export { kpiGroupVariants } from "../../../styles/src/components/kpi-group/index.ts";

export type { KpiGroupVariants } from "../../../styles/src/components/kpi-group/index.ts";
