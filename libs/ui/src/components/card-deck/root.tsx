import { visuallyHidden } from "@rivetjs/cdk/a11y";
import type { SwipeDirection } from "@rivetjs/cdk/card-deck";
import { controlledValue, setControlledValue } from "@rivetjs/cdk/interactions";
import { onCleanup, untrack } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import { cardDeckVariants } from "../../../styles/src/components/card-deck/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import type { Given } from "../../utils/given.ts";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { CardDeckContext } from "./context.ts";
import type { CardDeckActionType, CardDeckRenderItem, CardDeckState, SwipedCard } from "./context.ts";
import { createDeckMotion } from "./deck-motion.ts";
import { createPile } from "./pile.ts";
import { CardDeckStack } from "./stack.tsx";

const SLOTS = cardDeckVariants();

/** What an app passes to `CardDeck`: the items, how one is drawn, and what happens when it is thrown. */
export interface CardDeckRootProps<T> extends Omit<ElementProps<"div">, "onProgress"> {
  /** What the cards are made from, the first one on top. */
  items: readonly T[];
  /** The key of an item. @default its `id` */
  by?: (item: T) => string;
  /** What a screen reader calls the card. */
  textValue: (item: T) => string;
  /** Draws an item: one `CardDeck.Card`. Or your own layout, with the function in a `CardDeck.Stack`. */
  children: CardDeckRenderItem<T> | Content;
  /** Draws what stands below the pile: `CardDeck.Actions`. */
  renderActions?: () => Content;
  /** In place of the pile when every card is gone. */
  renderEmptyState?: () => Content;
  /** The cards that are gone, the last one at the end: a signal, or a value with `onSwipedChange`. */
  swiped?: Given<readonly SwipedCard[]>;
  /** The cards that are gone at first, when the deck keeps the state. */
  defaultSwiped?: readonly SwipedCard[];
  /** Another card is gone, or one came back. */
  onSwipedChange?: (swiped: readonly SwipedCard[]) => void;
  /** A card was thrown, or a button did it. */
  onSwipe?: (key: string, direction: SwipeDirection) => void;
  /** The last card came back to the pile. */
  onUndo?: (key: string) => void;
  /**
   * How far a card is, while it is pulled and while it flies: `-1` goes to the left, `0` in its place, `1` goes to the right. The same
   * number is `--card-deck-progress` in the card.
   */
  onProgress?: (progress: number, key: string) => void;
  /** What a screen reader hears when another card is on top; `name` is `undefined` when none is left. */
  announcement?: (name: string | undefined, position: number, total: number) => string;
  /** Cards stay where they are, for fingers and buttons. */
  isDisabled?: boolean;
  /** Turns off the short vibration of a phone when a mark is reached. */
  isSilent?: boolean;
}

/** A pile of cards that are thrown left or right, one after the other, and come back the way they left. */
export const CardDeckRoot = <T,>(props: CardDeckRootProps<T>): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "announcement",
    "by",
    "children",
    "class",
    "defaultSwiped",
    "isDisabled",
    "isSilent",
    "items",
    "onProgress",
    "onSwipe",
    "onSwipedChange",
    "onUndo",
    "ref",
    "renderActions",
    "renderEmptyState",
    "swiped",
    "textValue",
  ]);
  const root = createRef<HTMLDivElement>();
  const pile = createPile<T>(local);
  const motion = createDeckMotion(local, pile, root);
  const { flying, swiped, waiting } = pile;
  clientEffect(() => void motion.attach(), { when: "interaction" });
  onCleanup(motion.destroy);

  const state: CardDeckState = {
    can(action) {
      if (local.isDisabled) return false;
      return action === "undo" ? swiped.value().length > 0 : waiting().length > 0;
    },
    act: (action) => untrack(() => act(action)),
    position: () => Math.min(local.items.length, pile.position()),
    total: () => local.items.length,
    top: () => (waiting().length ? pile.keyOf(waiting()[0]!) : undefined),
  };

  /** Throws the top card, or takes the last one off the list of those that are gone. */
  const act = (action: CardDeckActionType): void => {
    const controller = motion.attach();
    if (!state.can(action)) return;
    if (action !== "undo") return controller?.swipe(action);
    const gone = controlledValue(swiped);
    const { key } = gone[gone.length - 1]!;
    // Still in the air: it is a card of the pile again.
    if (flying().has(key)) flying.set(new Set([...flying()].filter((each) => each !== key)));
    setControlledValue(swiped, gone.slice(0, -1));
    local.onUndo?.(key);
  };

  const isShort = typeof local.children === "function" && !isSlot(local.children);
  return (
    <div
      data-slot="card-deck"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
    >
      <Provider
        token={CardDeckContext}
        value={{
          state,
          attach: motion.attach,
          shown: pile.shown,
          keyOf: pile.keyOf as (item: unknown) => string,
          nameOf: (item) => local.textValue(item as T),
          placeOf: (key) => pile.places().get(key),
          goneOf: (key) => pile.gone().get(key),
          isEmpty: () => waiting().length === 0,
          empty: () => local.renderEmptyState?.(),
        }}
      >
        {isShort ? (
          <CardDeckStack>{local.children as CardDeckRenderItem<unknown>}</CardDeckStack>
        ) : (
          (local.children as Content)
        )}
        {() => local.renderActions?.()}
        <div role="status" style={visuallyHidden} data-slot="card-deck-status">
          {pile.said()}
        </div>
      </Provider>
    </div>
  );
};
