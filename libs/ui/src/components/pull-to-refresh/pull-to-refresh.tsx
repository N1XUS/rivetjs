import { attachPullToRefresh } from "@rivetjs/cdk/pull-to-refresh";
import type { PullToRefreshController } from "@rivetjs/cdk/pull-to-refresh";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { pullToRefreshVariants } from "../../../styles/src/components/pull-to-refresh/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { PartChildren, PartProps } from "../../utils/part-props.ts";
import { PullToRefreshContext } from "./context.ts";
import type { PullToRefreshState } from "./context.ts";
import { createControllerOptions } from "./controller-options.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { PullToRefreshLabels } from "./labels.ts";
import { createLoadingState } from "./loading-state.ts";

const SLOTS = pullToRefreshVariants();

/** What an app passes to load a list again and to show that it loads. */
export interface PullToRefreshRootProps extends Omit<PartProps<"div">, "onProgress"> {
  /** The list, or anything else that can be loaded again. */
  children?: Content;
  /** Loads. The spinner stays until the promise settles, also when it fails: tell people about a failure yourself. */
  onRefresh?: () => unknown;
  /**
   * Shows the spinner while true, for a list that other things load too. `onRefresh` then has to set it: the spinner goes when the
   * promise has settled and this is false.
   */
  isRefreshing?: boolean;
  /** The list does not follow the finger and the button is off. */
  isDisabled?: boolean;
  /** No vibration where letting go loads. */
  isSilent?: boolean;
  /** A mouse selects text instead of pulling; it still has the button and the wheel. Fingers pull as before. */
  isSelectable?: boolean;
  /**
   * Takes the place of the ring, `null` leaves it empty. As a function it hears when letting go loads and when it does.
   * `--pull-progress` around it runs from `0` to `1`, and beyond while the list is pulled further. Decoration: screen readers get the
   * words of `labels`.
   */
  indicator?: PartChildren<PullToRefreshState> | null;
  /** Classes of the box around the ring or your indicator. */
  indicatorClass?: string;
  /**
   * The button for keyboards and screen readers. Turn it off only when the page has a refresh button of its own.
   *
   * @default true
   */
  hasButton?: boolean;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<PullToRefreshLabels>;
  /** Called when loading begins and when it is over. */
  onRefreshingChange?: (isRefreshing: boolean) => void;
  /** Called while the list moves: `0` at rest, `1` where letting go loads, more beyond. Read once. */
  onProgress?: (progress: number) => void;
}

/**
 * A list that loads again when it is pulled down. With a height and `overflow-y-auto` it is the scroll container itself; without that it
 * follows the container or the page around it.
 */
export const PullToRefreshRoot = (props: PullToRefreshRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "hasButton",
    "indicator",
    "indicatorClass",
    "isDisabled",
    "isRefreshing",
    "isSelectable",
    "isSilent",
    "labels",
    "onPointerDown",
    "onProgress",
    "onRefresh",
    "onRefreshingChange",
    "ref",
  ]);
  const root = createRef<HTMLDivElement>();
  const loading = createLoadingState(local);
  const { isBusy, hasLoaded } = loading;
  const isArmed = signal(false);
  /** Looks up a text: the one of the app, or ours. */
  const label = (key: keyof PullToRefreshLabels): string => local.labels?.[key] ?? DEFAULT_LABELS[key];

  let attached: PullToRefreshController | undefined;
  /** Attaches the behaviour at its first use, so that a page nobody touches runs nothing. */
  const controller = (): PullToRefreshController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (attached ??= attachPullToRefresh(element, createControllerOptions(local, loading, isArmed)));
    });
  clientEffect(
    () => {
      const isOn = local.isRefreshing;
      const self = controller();
      if (isOn !== undefined) self?.setRefreshing(isOn);
      untrack(() => loading.follow(isOn));
    },
    { when: "interaction" },
  );
  onCleanup(() => attached?.destroy());

  /** Loads the list again, the same as a pull. */
  const refresh = (): void => controller()?.refresh();
  const state: PullToRefreshState = { isArmed, isRefreshing: isBusy, refresh };
  /** Draws the indicator of the app. A function: the parts in it read the context. */
  const indicator = (): Content => renderChildren(local.indicator, state);
  /** What screen readers hear, empty while there is nothing to say. */
  const status = (): string => {
    if (isBusy()) return label("refreshing");
    return hasLoaded() ? label("updated") : "";
  };
  return (
    <div
      data-slot="pull-to-refresh"
      {...rest}
      ref={(element) => {
        (root as unknown as Signal<HTMLElement>).set(element);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-pull-to-refresh=""
      data-refreshing={untrack(() => local.isRefreshing) ? "" : undefined}
      onPointerDown={(event) => {
        appFirst(local.onPointerDown, event);
        controller()?.press(event);
      }}
    >
      {local.hasButton === false ? null : (
        <button
          type="button"
          class={SLOTS.button()}
          data-slot="pull-to-refresh-button"
          disabled={local.isDisabled}
          aria-disabled={isBusy() ? "true" : undefined}
          onClick={() => refresh()}
        >
          {label("refresh")}
        </button>
      )}
      <Provider token={PullToRefreshContext} value={state}>
        <div
          class={composeSlotClassName(SLOTS.indicator, local.indicatorClass)}
          data-slot="pull-to-refresh-indicator"
          data-pull-indicator=""
          aria-hidden="true"
        >
          {local.indicator === undefined ? (
            <svg class={SLOTS.ring()} data-slot="pull-to-refresh-ring" viewBox="0 0 28 28" fill="none">
              <circle cx="14" cy="14" r="11" />
            </svg>
          ) : (
            indicator()
          )}
        </div>
        <div
          class={SLOTS.content()}
          data-slot="pull-to-refresh-content"
          data-pull-content=""
          aria-busy={isBusy() ? "true" : undefined}
        >
          {local.children}
        </div>
      </Provider>
      <span class={SLOTS.status()} data-slot="pull-to-refresh-status" role="status">
        {status()}
      </span>
    </div>
  );
};
