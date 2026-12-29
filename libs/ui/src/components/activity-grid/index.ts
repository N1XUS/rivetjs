import { ActivityGridLegend } from "./legend.tsx";
import type { ActivityGridLegendProps } from "./legend.tsx";
import { ActivityGridRoot } from "./root.tsx";
import type { ActivityGridRootProps } from "./root.tsx";
import type { ActivityGridDay } from "./types.ts";

/** Activity per day as a grid of squares, one column per week. */
export const ActivityGrid = Object.assign(ActivityGridRoot, {
  Root: ActivityGridRoot,
  Legend: ActivityGridLegend,
});

/** The props of the parts by name, such as `ActivityGrid["LegendProps"]`. */
export type ActivityGrid = {
  Props: ActivityGridRootProps;
  RootProps: ActivityGridRootProps;
  LegendProps: ActivityGridLegendProps;
  /** One entry of `data`, a date with its count. */
  Day: ActivityGridDay;
};

export { activityGridVariants } from "../../../styles/src/components/activity-grid/index.ts";
export type { ActivityGridVariants } from "../../../styles/src/components/activity-grid/index.ts";
export { ActivityGridLegend } from "./legend.tsx";
export type { ActivityGridLegendProps } from "./legend.tsx";
export { ActivityGridRoot } from "./root.tsx";
export type { ActivityGridRootProps, ActivityGridRootProps as ActivityGridProps } from "./root.tsx";
export type { ActivityGridDay, ActivityGridDayState } from "./types.ts";
