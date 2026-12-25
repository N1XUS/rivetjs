import { ActivityGridLegend, ActivityGridRoot } from "./activity-grid.tsx";
import type { ActivityGridDay, ActivityGridLegendProps, ActivityGridRootProps } from "./activity-grid.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const ActivityGrid = Object.assign(ActivityGridRoot, {
  Root: ActivityGridRoot,
  Legend: ActivityGridLegend,
});

export type ActivityGrid = {
  Props: ActivityGridRootProps;
  RootProps: ActivityGridRootProps;
  LegendProps: ActivityGridLegendProps;
  Day: ActivityGridDay;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { ActivityGridLegend, ActivityGridRoot } from "./activity-grid.tsx";
export type { ActivityGridDay, ActivityGridLegendProps, ActivityGridRootProps, ActivityGridRootProps as ActivityGridProps } from "./activity-grid.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { activityGridVariants } from "../../../styles/src/components/activity-grid/index.ts";

export type { ActivityGridVariants } from "../../../styles/src/components/activity-grid/index.ts";
