import type { LayeredCardPosition, LayeredCardProgress } from "@rivetjs/cdk/layered-card";
import { onCleanup, untrack } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { layeredCardVariants } from "../../../styles/src/components/layered-card/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import type { Given } from "../../utils/given.ts";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { createCardState } from "./card-state.ts";
import { LayeredCardContext } from "./context.ts";
import type { LayeredCardState } from "./context.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { LayeredCardLabels } from "./labels.ts";

const SLOTS = layeredCardVariants();

/** What an app passes to `LayeredCard`: the two layers, the position, and what a pull loads. */
export interface LayeredCardRootProps extends Omit<ElementProps<"div">, "onProgress"> {
  /** `LayeredCard.Back` and `LayeredCard.Card`, one after the other. */
  children?: Content;
  /**
   * `"rest"`: the lower part of the card shows. `"full"`: it covers the layer. `"back"`: the layer is in front and the card is away.
   * Give a signal to move the card from your code.
   */
  position?: Given<LayeredCardPosition>;
  /** Where it is at first, when the card decides. @default "rest" */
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
  /** Loading has started or ended, whoever has asked for it. */
  onRefreshingChange?: (isRefreshing: boolean) => void;
  /** What the card does when the layer comes to the front: it leaves, or folds to its title. @default "leave" */
  away?: "leave" | "fold";
  /** How much of the card shows at rest, as a CSS length. `cqh` is a share of the whole. @default "40cqh" */
  peek?: string;
  /** The card comes to rest low or full, never between. @default false */
  isSettling?: boolean;
  /**
   * Stays at the top while the card is full, for a name and a key number. A function when it has parts of the card in it, such as
   * `LayeredCard.Close`, or a component with `useLayeredCard()`.
   */
  bar?: PartChildren<LayeredCardState>;
  /** In place of the ring. In CSS `--layered-card-pull` goes from 0 to 1 on it. */
  indicator?: Content;
  /** No vibration where letting go loads. */
  isSilent?: boolean;
  /** A mouse selects text instead of pulling; it still has the button and the wheel. Fingers pull as before. */
  isSelectable?: boolean;
  /** Replaces the English texts, all of them or some. */
  labels?: Partial<LayeredCardLabels>;
}

/** A card that scrolls over a layer that stays. Pulled down it loads, and the layer can come to the front. */
export const LayeredCardRoot = (props: LayeredCardRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "away",
    "bar",
    "children",
    "class",
    "defaultPosition",
    "indicator",
    "isRefreshing",
    "isSettling",
    "isSelectable",
    "isSilent",
    "labels",
    "onPointerDown",
    "onPositionChange",
    "onProgress",
    "onRefresh",
    "onRefreshingChange",
    "peek",
    "position",
    "ref",
    "style",
  ]);
  const root = createRef<HTMLDivElement>();
  const card = createCardState(local, root);
  const { shared, hasRefresh } = card;
  clientEffect(card.follow, { when: "visible" });
  onCleanup(card.destroy);

  /** Looks up a text: the one of the app, or ours. */
  const word = (key: keyof LayeredCardLabels): string => local.labels?.[key] ?? DEFAULT_LABELS[key];
  /** What a screen reader says about the loading. */
  const announced = (): string => {
    if (shared.isRefreshing()) return word("refreshing");
    return card.hasLoaded() ? word("updated") : "";
  };
  return (
    <div
      data-slot="layered-card"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      style={{ "--layered-card-peek": local.peek, ...(local.style as object) }}
      data-layered-card=""
      data-position={card.first}
      data-away={local.away ?? "leave"}
      data-settling={local.isSettling ? "" : undefined}
      data-refreshing={untrack(() => local.isRefreshing) ? "" : undefined}
      onPointerDown={(event) => {
        appFirst(local.onPointerDown, event);
        card.attach()?.press(event);
      }}
    >
      {hasRefresh ? (
        <button
          type="button"
          class={SLOTS.refresh()}
          data-slot="layered-card-refresh"
          aria-disabled={shared.isRefreshing() ? "true" : undefined}
          onClick={() => shared.refresh()}
        >
          {word("refresh")}
        </button>
      ) : null}
      <div class={SLOTS.view()} data-slot="layered-card-view" data-layer-view="">
        <div class={SLOTS.stop()} aria-hidden="true" />
        <Provider
          token={LayeredCardContext}
          value={{
            state: shared,
            hasRefresh,
            first: card.first,
            indicator: () => local.indicator,
            word,
            toggle: () => card.attach()?.toggle(),
          }}
        >
          {local.bar === undefined ? null : (
            <div class={SLOTS.top()}>
              <div class={SLOTS.bar()} data-slot="layered-card-bar" data-layer-bar="">
                {renderChildren(local.bar, shared)}
              </div>
            </div>
          )}
          {local.children}
        </Provider>
      </div>
      {hasRefresh ? (
        <span class={SLOTS.status()} data-slot="layered-card-status" role="status">
          {announced()}
        </span>
      ) : null}
    </div>
  );
};
