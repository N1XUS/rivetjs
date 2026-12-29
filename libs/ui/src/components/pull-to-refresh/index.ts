import type { PullToRefreshLabels } from "./labels.ts";
import { PullToRefreshRoot } from "./pull-to-refresh.tsx";
import type { PullToRefreshRootProps } from "./pull-to-refresh.tsx";

/** A list that loads again when it is pulled down. */
export const PullToRefresh = Object.assign(PullToRefreshRoot, {
  Root: PullToRefreshRoot,
});

/** The types of the component by name, such as `PullToRefresh["RootProps"]`. */
export type PullToRefresh = {
  Props: PullToRefreshRootProps;
  RootProps: PullToRefreshRootProps;
  /** The words of the component, for a dictionary of yours. */
  Labels: PullToRefreshLabels;
};

export { pullToRefreshVariants } from "../../../styles/src/components/pull-to-refresh/index.ts";
export type { PullToRefreshVariants } from "../../../styles/src/components/pull-to-refresh/index.ts";
export { usePullToRefresh } from "./context.ts";
export type { PullToRefreshState } from "./context.ts";
export type { PullToRefreshLabels } from "./labels.ts";
export { PullToRefreshRoot } from "./pull-to-refresh.tsx";
export type {
  PullToRefreshRootProps,
  PullToRefreshRootProps as PullToRefreshProps,
} from "./pull-to-refresh.tsx";
