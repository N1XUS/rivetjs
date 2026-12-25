// PullToRefresh: a list that loads again when it is pulled down. Spec: docs/design/specs/2026-12-23-touch-components-design.md.
// - Behaviour is `attachPullToRefresh` of `@rivetjs/cdk/pull-to-refresh`; this file is markup and labels.
// - Give it a height and `overflow-y-auto` and it is the scroll container; without that it follows the container or the page around
//   it.
// - The ring is CSS on `--pull-progress`, so a custom `indicator` can use the same number.
import { attachPullToRefresh } from "@rivetjs/cdk/pull-to-refresh";
import type { PullToRefreshController } from "@rivetjs/cdk/pull-to-refresh";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { pullToRefreshVariants } from "../../../styles/src/components/pull-to-refresh/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = pullToRefreshVariants();

type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref" | "onProgress"> & { class?: string; children?: Content };

interface PullToRefreshLabels {
  /** The button for keyboards and screen readers. */
  refresh: string;
  /** Announced when loading starts. */
  refreshing: string;
  /** Announced when it is done. */
  updated: string;
}

const LABELS: PullToRefreshLabels = { refresh: "Refresh", refreshing: "Refreshing", updated: "Updated" };

/* -------------------------------------------------------------------------------------------------
 * PullToRefresh Root
 * -----------------------------------------------------------------------------------------------*/
interface PullToRefreshRootProps extends DivProps {
  /** The list. */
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
  /** Takes the place of the ring. `--pull-progress` on it runs from `0` to `1`, and beyond while the list is pulled further. */
  indicator?: Content;
  /** Replaces the English texts. */
  labels?: Partial<PullToRefreshLabels>;
  onRefreshingChange?: (isRefreshing: boolean) => void;
  /** Called while the list moves: `0` at rest, `1` where letting go loads, more beyond. Read once. */
  onProgress?: (progress: number) => void;
}

const PullToRefreshRoot = (props: PullToRefreshRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "indicator",
    "isDisabled",
    "isRefreshing",
    "isSelectable",
    "isSilent",
    "labels",
    "onProgress",
    "onRefresh",
    "onRefreshingChange",
  ]);
  const root = createRef<HTMLDivElement>();
  const isLoading = signal(false);
  const hasLoaded = signal(false);
  const isBusy = () => local.isRefreshing ?? isLoading();
  /** The app keeps the state: the end of its loading is told here. A failure has told its own story. */
  let wasOn: boolean | undefined;
  let hasFailed = false;
  const follow = (isOn: boolean | undefined): void => {
    if (isOn) hasFailed = false;
    if (isOn === undefined || isOn === wasOn) return;
    if (isOn || wasOn) hasLoaded.set(!isOn && !hasFailed);
    wasOn = isOn;
  };
  const word = (key: keyof PullToRefreshLabels): string => local.labels?.[key] ?? LABELS[key];

  let pull: PullToRefreshController | undefined;
  const attach = (): PullToRefreshController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (pull ??= attachPullToRefresh(element, {
        get isDisabled() {
          return untrack(() => local.isDisabled);
        },
        get isRefreshing() {
          return untrack(() => local.isRefreshing);
        },
        get isSelectable() {
          return untrack(() => local.isSelectable);
        },
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        onRefresh: async () => {
          hasLoaded.set(false);
          try {
            await local.onRefresh?.();
          } catch (error) {
            hasFailed = true;
            hasLoaded.set(false);
            throw error;
          }
          hasLoaded.set(true);
        },
        onRefreshingChange: (isOn) => {
          isLoading.set(isOn);
          local.onRefreshingChange?.(isOn);
        },
        onProgress: local.onProgress ? (progress) => local.onProgress?.(progress) : undefined,
      }));
    });
  clientEffect(
    () => {
      const isOn = local.isRefreshing;
      const self = attach();
      if (isOn !== undefined) self?.setRefreshing(isOn);
      untrack(() => follow(isOn));
    },
    { when: "interaction" },
  );
  onCleanup(() => pull?.destroy());

  return (
    <div
      {...rest}
      ref={root}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-slot="pull-to-refresh"
      data-pull-to-refresh=""
      data-refreshing={untrack(() => local.isRefreshing) ? "" : undefined}
      onPointerDown={(event) => attach()?.press(event)}
    >
      <button
        type="button"
        class={SLOTS.button()}
        data-slot="pull-to-refresh-button"
        disabled={local.isDisabled}
        aria-disabled={isBusy() ? "true" : undefined}
        onClick={() => attach()?.refresh()}
      >
        {word("refresh")}
      </button>
      <div class={SLOTS.indicator()} data-slot="pull-to-refresh-indicator" data-pull-indicator="" aria-hidden="true">
        {local.indicator ?? (
          <svg class={SLOTS.ring()} data-slot="pull-to-refresh-ring" viewBox="0 0 28 28" fill="none">
            <circle cx="14" cy="14" r="11" />
          </svg>
        )}
      </div>
      <div class={SLOTS.content()} data-slot="pull-to-refresh-content" data-pull-content="" aria-busy={isBusy() ? "true" : undefined}>
        {local.children}
      </div>
      <span class={SLOTS.status()} data-slot="pull-to-refresh-status" role="status">
        {isBusy() ? word("refreshing") : hasLoaded() ? word("updated") : ""}
      </span>
    </div>
  );
};

export { PullToRefreshRoot };
export type { PullToRefreshRootProps, PullToRefreshLabels };
