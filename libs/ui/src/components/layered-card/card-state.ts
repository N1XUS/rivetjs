import { controllable } from "@rivetjs/cdk/interactions";
import { attachLayeredCard } from "@rivetjs/cdk/layered-card";
import type {
  LayeredCardController,
  LayeredCardOptions,
  LayeredCardPosition,
} from "@rivetjs/cdk/layered-card";
import { untrack } from "@rivetjs/reactivity";

import { accessorIfLive } from "../../utils/live.tsx";
import type { LayeredCardState } from "./context.ts";
import { createLoading } from "./loading.ts";
import type { LayeredCardRootProps } from "./root.tsx";

/** Holds the position of the card and whether it loads, and starts the motion of `@rivetjs/cdk/layered-card` when it is needed. */
export function createCardState(props: LayeredCardRootProps, root: () => HTMLElement | null | undefined) {
  const given = accessorIfLive(props, "position") as LayeredCardRootProps["position"];
  const position = controllable<LayeredCardPosition>(
    given,
    untrack(() => props.defaultPosition ?? "rest"),
    () => {},
  );
  const first = untrack(position.value);
  const hasRefresh = untrack(() => props.onRefresh !== undefined);
  const loading = createLoading(props);
  let layer: LayeredCardController | undefined;

  /** Asks the app for a position a person or a button wants. `false`: the card stays. */
  const accept = (next: LayeredCardPosition): boolean => {
    if (props.onPositionChange?.(next) === false) return false;
    if (position.isSignal || !position.isControlled) position.value.set(next);
    // Somebody else keeps the position: it moves when they say so.
    return untrack(position.value) === next;
  };

  /** Connects the motion to the props. Getters keep a live prop live. */
  const createOptions = (): LayeredCardOptions => {
    const options: LayeredCardOptions = {
      get isRefreshing() {
        return untrack(() => props.isRefreshing);
      },
      get isSettling() {
        return untrack(() => props.isSettling);
      },
      get isSelectable() {
        return untrack(() => props.isSelectable);
      },
      get isSilent() {
        return untrack(() => props.isSilent);
      },
      onPositionChange: accept,
      onProgress: props.onProgress ? (progress) => props.onProgress?.(progress) : undefined,
      onRefresh: hasRefresh ? loading.run : undefined,
      onRefreshingChange(isOn) {
        loading.set(isOn);
        props.onRefreshingChange?.(isOn);
      },
    };
    return options;
  };

  /** Starts the motion on the first need, nothing before the card is in the page. */
  const attach = (): LayeredCardController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      layer ??= attachLayeredCard(element, createOptions());
      return layer;
    });

  const shared: LayeredCardState = {
    position: () => position.value(),
    go: (next) =>
      untrack(() => {
        if (next !== position.value() && accept(next)) attach()?.go(next);
      }),
    isRefreshing: loading.isBusy,
    refresh: () => attach()?.refresh(),
  };

  return {
    first,
    hasRefresh,
    hasLoaded: loading.hasLoaded,
    shared,
    attach,

    /** Goes along with a position and a loading that the app holds. Runs again whenever one of them changes. */
    follow(): void {
      const next = position.value();
      const isOn = props.isRefreshing;
      const motion = attach();
      motion?.go(next);
      if (isOn !== undefined) motion?.setRefreshing(isOn);
      untrack(() => loading.follow(isOn));
    },

    /** Ends the motion and removes its listeners. */
    destroy: (): void => layer?.destroy(),
  };
}
