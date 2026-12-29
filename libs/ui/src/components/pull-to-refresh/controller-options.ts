import type { PullToRefreshOptions } from "@rivetjs/cdk/pull-to-refresh";
import { untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import type { LoadingState } from "./loading-state.ts";
import type { PullToRefreshRootProps } from "./pull-to-refresh.tsx";

/** The props of the root that the controller reads, live. */
type ControllerProps = Pick<
  PullToRefreshRootProps,
  "isDisabled" | "isRefreshing" | "isSelectable" | "isSilent" | "onProgress" | "onRefreshingChange"
>;

/** Connects the controller to the props and signals of the root. Getters keep a live prop live. */
export function createControllerOptions(
  props: ControllerProps,
  loading: LoadingState,
  isArmed: Signal<boolean>,
): PullToRefreshOptions {
  const options: PullToRefreshOptions = {
    get isDisabled() {
      return untrack(() => props.isDisabled);
    },
    get isRefreshing() {
      return untrack(() => props.isRefreshing);
    },
    get isSelectable() {
      return untrack(() => props.isSelectable);
    },
    get isSilent() {
      return untrack(() => props.isSilent);
    },
    onRefresh: loading.load,
    onRefreshingChange(isOn) {
      loading.setLoading(isOn);
      props.onRefreshingChange?.(isOn);
    },
    onArmedChange: (isOn) => isArmed.set(isOn),
    onProgress: props.onProgress ? (progress) => props.onProgress?.(progress) : undefined,
  };
  return options;
}
