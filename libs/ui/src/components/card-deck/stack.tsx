import { untrack } from "@rivetjs/reactivity";
import { For, Show } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { cardDeckVariants } from "../../../styles/src/components/card-deck/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { useDeck } from "./context.ts";
import type { CardDeckItemState, CardDeckRenderItem } from "./context.ts";

const SLOTS = cardDeckVariants();

/** What an app passes to `CardDeck.Stack`: how an item is drawn. */
export interface CardDeckStackProps<T = unknown> extends ElementProps<"div"> {
  /** Draws an item: one `CardDeck.Card`. */
  children: CardDeckRenderItem<T>;
}

/** The pile, for a layout of your own. */
export const CardDeckStack = <T,>(props: CardDeckStackProps<T>): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onPointerDown"]);
  const deck = useDeck("CardDeck.Stack");
  const { act } = deck.state;
  return (
    <div
      data-slot="card-deck-stack"
      {...rest}
      class={composeSlotClassName(SLOTS.stack, local.class)}
      data-card-deck=""
      onPointerDown={(event) => {
        if (appFirst(local.onPointerDown, event)) deck.attach()?.press(event);
      }}
    >
      <For each={deck.shown()} by={deck.keyOf}>
        {(item) => {
          const key = untrack(() => deck.keyOf(item()));
          /** Its place in the pile; `undefined` once it is gone. */
          const place = () => deck.placeOf(key);
          const state: CardDeckItemState = { act, isTop: () => place() === 0, place: () => place() ?? 0 };
          return (
            <div
              class={SLOTS.place()}
              role="group"
              aria-label={deck.nameOf(item())}
              tabIndex={-1}
              data-slot="card-deck-place"
              data-deck-card=""
              data-key={key}
              data-top={place() === 0 ? "" : undefined}
              data-gone={deck.goneOf(key)}
              inert={place() !== 0}
              style={{ "--card-deck-place": String(place() ?? 0) }}
            >
              {() => local.children(item as () => T, state)}
            </div>
          );
        }}
      </For>
      <Show when={deck.isEmpty()}>
        <div class={SLOTS.empty()} data-slot="card-deck-empty">
          {deck.empty()}
        </div>
      </Show>
    </div>
  );
};
