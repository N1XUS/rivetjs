import { signal } from "@rivetjs/reactivity";

import type { LayeredCardRootProps } from "./root.tsx";

/** Whether the card loads and how that ended, see `createLoading`. */
export type Loading = ReturnType<typeof createLoading>;

/** Knows whether the card is loading, and whether a screen reader may hear that it is done. A failure has told its own story. */
export function createLoading(props: Pick<LayeredCardRootProps, "isRefreshing" | "onRefresh">) {
  const isLoading = signal(false);
  const hasLoaded = signal(false);
  /** What the app said last, when it keeps the state itself. */
  let wasOn: boolean | undefined;
  let hasFailed = false;

  return {
    /** Tells whether the last loading went well. */
    hasLoaded,
    /** Tells whether it loads: as the app says, or as we know. */
    isBusy: (): boolean => props.isRefreshing ?? isLoading(),
    /** Remembers whether the ring is in sight. */
    set(isOn: boolean): void {
      isLoading.set(isOn);
    },

    /** Goes along with an app that keeps the state itself: the end of its loading is told here. */
    follow(isOn: boolean | undefined): void {
      if (isOn) hasFailed = false;
      if (isOn === undefined || isOn === wasOn) return;
      if (isOn || wasOn) hasLoaded.set(!isOn && !hasFailed);
      wasOn = isOn;
    },

    /** Runs `onRefresh` of the app. A failure is passed on. */
    async run(): Promise<void> {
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
}
