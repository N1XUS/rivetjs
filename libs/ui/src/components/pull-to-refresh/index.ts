import { PullToRefreshRoot } from "./pull-to-refresh.tsx";
import type { PullToRefreshLabels, PullToRefreshRootProps } from "./pull-to-refresh.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const PullToRefresh = Object.assign(PullToRefreshRoot, {
  Root: PullToRefreshRoot,
});

export type PullToRefresh = {
  Props: PullToRefreshRootProps;
  RootProps: PullToRefreshRootProps;
  Labels: PullToRefreshLabels;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { PullToRefreshRoot } from "./pull-to-refresh.tsx";
export type { PullToRefreshRootProps, PullToRefreshRootProps as PullToRefreshProps, PullToRefreshLabels } from "./pull-to-refresh.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { pullToRefreshVariants } from "../../../styles/src/components/pull-to-refresh/index.ts";

export type { PullToRefreshVariants } from "../../../styles/src/components/pull-to-refresh/index.ts";
