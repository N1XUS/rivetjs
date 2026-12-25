// LayeredCard: a card that scrolls over a layer that stays. Spec: docs/design/specs/2026-12-23-touch-components-design.md.
// - Behaviour is `attachLayeredCard` of `@rivetjs/cdk/layered-card`; this file is markup, names and the position.
// - Scrolling is the browser's, and the change of shape is CSS on the scroll timeline (layered-card.css), so both work before any
//   code is there.
// - After the first press the cdk owns `data-position`, `inert` and `aria-expanded`; the server renders them from the first value.
import { controllable } from "@rivetjs/cdk/interactions";
import { attachLayeredCard } from "@rivetjs/cdk/layered-card";
import type { LayeredCardController, LayeredCardPosition, LayeredCardProgress } from "@rivetjs/cdk/layered-card";
import { Icon } from "@rivetjs/kit/icon";
import { createContext, onCleanup, signal, untrack, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { X } from "lucide";

import { layeredCardVariants } from "../../../styles/src/components/layered-card/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { accessorIfLive, splitLive } from "../../utils/live.tsx";

const SLOTS = layeredCardVariants();

type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref"> & { class?: string; children?: Content };

interface LayeredCardLabels {
  /** The button for keyboards and screen readers. */
  refresh: string;
  /** Announced when loading starts. */
  refreshing: string;
  /** Announced when it is done. */
  updated: string;
}

const LABELS: LayeredCardLabels = { refresh: "Refresh", refreshing: "Refreshing", updated: "Updated" };

const LayeredCardContext = createContext<{ hasRefresh?: boolean; first?: LayeredCardPosition; layer?: () => LayeredCardController | undefined }>({});

/* -------------------------------------------------------------------------------------------------
 * LayeredCard Root
 * -----------------------------------------------------------------------------------------------*/
interface LayeredCardRootProps extends Omit<DivProps, "onProgress"> {
  /** `LayeredCard.Back` and `LayeredCard.Card`. */
  children?: Content;
  /**
   * `"rest"`: the lower part of the card shows. `"full"`: it covers the layer. `"back"`: the layer is in front and the card is away.
   * Give a signal to move the card from your code.
   */
  position?: LayeredCardPosition | Signal<LayeredCardPosition> | (() => LayeredCardPosition);
  /** @default "rest" */
  defaultPosition?: LayeredCardPosition;
  /** A person changed the position. Return `false` to refuse; what the browser scrolls itself is only reported. */
  onPositionChange?: (position: LayeredCardPosition) => unknown;
  /**
   * Every change of three numbers from `0` to `1`: `progress` to full, `pull` to where letting go loads, `reveal` to the layer in
   * front. In CSS they are `--layered-card-progress`, `--layered-card-pull` and `--layered-card-reveal` on `LayeredCard.Back`. Read
   * once.
   */
  onProgress?: (progress: LayeredCardProgress) => void;
  /** Loads after a pull. The ring stays until the promise settles, also when it fails. Without it a pull springs back. */
  onRefresh?: () => unknown;
  /** Shows the ring while true. `onRefresh` then has to set it: the ring goes when the promise has settled and this is false. */
  isRefreshing?: boolean;
  onRefreshingChange?: (isRefreshing: boolean) => void;
  /** What the card does when the layer comes to the front: it leaves, or folds to its title. @default "leave" */
  away?: "leave" | "fold";
  /** How much of the card shows at rest, as a CSS length. `cqh` is a share of the whole. @default "40cqh" */
  peek?: string;
  /** The card comes to rest low or full, never between. @default false */
  isSettling?: boolean;
  /** Stays at the top while the card is full, for a name and a key number. */
  bar?: Content;
  /** No vibration where letting go loads. */
  isSilent?: boolean;
  /** A mouse selects text instead of pulling; it still has the button and the wheel. Fingers pull as before. */
  isSelectable?: boolean;
  /** Replaces the English texts. */
  labels?: Partial<LayeredCardLabels>;
}

const LayeredCardRoot = (props: LayeredCardRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "away",
    "bar",
    "children",
    "class",
    "defaultPosition",
    "isRefreshing",
    "isSettling",
    "isSelectable",
    "isSilent",
    "labels",
    "onPositionChange",
    "onProgress",
    "onRefresh",
    "onRefreshingChange",
    "peek",
    "position",
    "style",
  ]);
  const given = accessorIfLive(local, "position") as LayeredCardRootProps["position"];
  const state = controllable<LayeredCardPosition>(
    given,
    untrack(() => local.defaultPosition ?? "rest"),
    () => {},
  );
  const first = untrack(state.value);
  const hasRefresh = untrack(() => local.onRefresh !== undefined);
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
  const word = (key: keyof LayeredCardLabels): string => local.labels?.[key] ?? LABELS[key];

  let layer: LayeredCardController | undefined;
  const attach = (): LayeredCardController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (layer ??= attachLayeredCard(element, {
        get isRefreshing() {
          return untrack(() => local.isRefreshing);
        },
        get isSettling() {
          return untrack(() => local.isSettling);
        },
        get isSelectable() {
          return untrack(() => local.isSelectable);
        },
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        onPositionChange: (next) => {
          if (local.onPositionChange?.(next) === false) return false;
          if (state.isSignal || !state.isControlled) state.value.set(next);
          // Somebody else keeps the position: it moves when they say so.
          return untrack(state.value) === next;
        },
        onProgress: local.onProgress ? (progress) => local.onProgress?.(progress) : undefined,
        onRefresh: hasRefresh
          ? async () => {
              hasLoaded.set(false);
              try {
                await local.onRefresh?.();
              } catch (error) {
                hasFailed = true;
                hasLoaded.set(false);
                throw error;
              }
              hasLoaded.set(true);
            }
          : undefined,
        onRefreshingChange: (isOn) => {
          isLoading.set(isOn);
          local.onRefreshingChange?.(isOn);
        },
      }));
    });
  clientEffect(
    () => {
      const position = state.value();
      const isOn = local.isRefreshing;
      const self = attach();
      self?.go(position);
      if (isOn !== undefined) self?.setRefreshing(isOn);
      untrack(() => follow(isOn));
    },
    { when: "visible" },
  );
  onCleanup(() => layer?.destroy());

  return (
    <div
      {...rest}
      ref={root}
      class={composeSlotClassName(SLOTS.base, local.class)}
      style={{ "--layered-card-peek": local.peek, ...(local.style as object) }}
      data-slot="layered-card"
      data-layered-card=""
      data-position={first}
      data-away={local.away ?? "leave"}
      data-settling={local.isSettling ? "" : undefined}
      data-refreshing={untrack(() => local.isRefreshing) ? "" : undefined}
      onPointerDown={(event) => attach()?.press(event)}
    >
      {hasRefresh ? (
        <button
          type="button"
          class={SLOTS.refresh()}
          data-slot="layered-card-refresh"
          aria-disabled={isBusy() ? "true" : undefined}
          onClick={() => attach()?.refresh()}
        >
          {word("refresh")}
        </button>
      ) : null}
      <div class={SLOTS.view()} data-slot="layered-card-view" data-layer-view="">
        <div class={SLOTS.stop()} aria-hidden="true" />
        {local.bar === undefined ? null : (
          <div class={SLOTS.top()}>
            <div class={SLOTS.bar()} data-slot="layered-card-bar" data-layer-bar="">
              {local.bar}
            </div>
          </div>
        )}
        <Provider token={LayeredCardContext} value={{ hasRefresh, first, layer: attach }}>
          {local.children}
        </Provider>
      </div>
      {hasRefresh ? (
        <span class={SLOTS.status()} data-slot="layered-card-status" role="status">
          {isBusy() ? word("refreshing") : hasLoaded() ? word("updated") : ""}
        </span>
      ) : null}
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * LayeredCard Back / Card
 * -----------------------------------------------------------------------------------------------*/
/** The layer that stays. As large as the whole; the lower part is under the card at rest. */
const LayeredCardBack = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.back, local.class)} data-slot="layered-card-back" data-layer-back="" tabIndex={-1}>
      {local.children}
    </div>
  );
};

/** What scrolls over it. */
const LayeredCardCard = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(LayeredCardContext);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.card, local.class)} data-slot="layered-card-card" data-layer-card="">
      <div class={SLOTS.skin()} data-slot="layered-card-skin" aria-hidden="true" />
      {context.hasRefresh ? (
        <div class={SLOTS.indicator()} data-slot="layered-card-indicator" data-layer-ring="" aria-hidden="true">
          <svg class={SLOTS.ring()} viewBox="0 0 28 28" fill="none">
            <circle cx="14" cy="14" r="11" />
          </svg>
        </div>
      ) : null}
      {local.children}
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * LayeredCard Title / Close
 * -----------------------------------------------------------------------------------------------*/
interface LayeredCardTitleProps extends Omit<JSX.IntrinsicElements["h2"], "class" | "children" | "ref"> {
  class?: string;
  children?: Content;
}

/** The heading of the card, and the button that opens and closes it. Stays in sight while the card scrolls. */
const LayeredCardTitle = (props: LayeredCardTitleProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(LayeredCardContext);
  return (
    <h2 {...rest} class={composeSlotClassName(SLOTS.title, local.class)} data-slot="layered-card-title" data-layer-title="">
      <button
        type="button"
        class={SLOTS.trigger()}
        data-slot="layered-card-trigger"
        aria-expanded={context.first === "full"}
        onClick={() => context.layer?.()?.toggle()}
      >
        <span class={SLOTS.handle()} aria-hidden="true" />
        <span class={SLOTS.label()}>{local.children}</span>
        <span class={SLOTS.arrow()} aria-hidden="true" />
      </button>
    </h2>
  );
};

interface LayeredCardCloseProps extends Omit<JSX.IntrinsicElements["button"], "class" | "children" | "ref" | "onClick"> {
  /** The icon. @default a cross */
  children?: Content;
  class?: string;
}

/** Brings the card back. Put it in `LayeredCard.Back`; it shows while the layer is in front. */
const LayeredCardClose = (props: LayeredCardCloseProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(LayeredCardContext);
  return (
    <button
      type="button"
      aria-label="Show the card"
      {...rest}
      class={composeSlotClassName(SLOTS.close, local.class)}
      data-slot="layered-card-close"
      data-layer-close=""
      onClick={(event) => {
        // The layer below may have a click of its own that brings it to the front.
        event.stopPropagation();
        context.layer?.()?.toggle();
      }}
    >
      {local.children ?? <Icon icon={X} />}
    </button>
  );
};

export { LayeredCardRoot, LayeredCardBack, LayeredCardCard, LayeredCardTitle, LayeredCardClose };
export type {
  LayeredCardRootProps,
  DivProps as LayeredCardBackProps,
  DivProps as LayeredCardCardProps,
  LayeredCardTitleProps,
  LayeredCardCloseProps,
  LayeredCardLabels,
  LayeredCardPosition,
  LayeredCardProgress,
};
