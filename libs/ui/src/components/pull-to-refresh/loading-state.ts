import { signal } from "@rivetjs/reactivity";

import type { PullToRefreshRootProps } from "./pull-to-refresh.tsx";

/** Whether the list loads, and how the last loading ended. */
export interface LoadingState {
  /** Whether something loads now: what the app says, else what we know. */
  isBusy: () => boolean;
  /** Whether the last loading brought something new, to announce it. */
  hasLoaded: () => boolean;
  /** Notes that the list waits, or waits no longer. */
  setLoading: (isOn: boolean) => void;
  /** Notes what the app says, when it keeps the state itself. */
  follow: (isOn: boolean | undefined) => void;
  /** Calls `onRefresh` of the app and notes how it ends. A failure is passed on. */
  load: () => Promise<void>;
}

/** Keeps the state of loading for an app that does not, and follows an app that does. */
export function createLoadingState(
  props: Pick<PullToRefreshRootProps, "isRefreshing" | "onRefresh">,
): LoadingState {
  const isLoading = signal(false);
  const hasLoaded = signal(false);
  /** What the app said the last time, `undefined` when it does not keep the state. */
  let wasOn: boolean | undefined;
  /** A failure has told its own story: nothing is announced as updated after it. */
  let hasFailed = false;

  const state: LoadingState = {
    isBusy: () => props.isRefreshing ?? isLoading(),
    hasLoaded,
    setLoading: (isOn) => isLoading.set(isOn),
    follow(isOn) {
      if (isOn) hasFailed = false;
      if (isOn === undefined || isOn === wasOn) return;
      if (isOn || wasOn) hasLoaded.set(!isOn && !hasFailed);
      wasOn = isOn;
    },
    async load() {
      hasLoaded.set(false);
      try {
        await props.onRefresh?.();
      } catch (error) {
        hasFailed = true;
        hasLoaded.set(false);
        throw error;
      }
      hasLoaded.set(true);
    },
  };
  return state;
}
