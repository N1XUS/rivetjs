// CardDeck: a pile of cards that are thrown left or right. Spec: docs/design/specs/2026-12-23-touch-components-design.md.
// - Behaviour is `attachCardDeck` of `@rivetjs/cdk/card-deck`; this file is the pile, the buttons and what a screen reader hears.
// - `swiped` is the whole state: the cards that are gone and where they went, the last one at the end. Undo takes it off again.
// - The page holds the top three cards and the ones that are still flying.
import { visuallyHidden } from "@rivetjs/cdk/a11y";
import { attachCardDeck } from "@rivetjs/cdk/card-deck";
import type { CardDeckController, SwipeDirection } from "@rivetjs/cdk/card-deck";
import { controllable, controlledValue, setControlledValue } from "@rivetjs/cdk/interactions";
import { computed, createContext, onCleanup, signal, untrack, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, For, Provider, ref as createRef, Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { cardDeckVariants } from "../../../styles/src/components/card-deck/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { accessorIfLive, splitLive } from "../../utils/live.tsx";

const SLOTS = cardDeckVariants();
/** Cards of the pile that are on the page. */
const DEPTH = 3;

type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref"> & { class?: string; children?: Content };

interface SwipedCard {
  key: string;
  direction: SwipeDirection;
}

type CardDeckActionType = SwipeDirection | "undo";

interface CardDeckContextValue {
  can: (action: CardDeckActionType) => boolean;
  act: (action: CardDeckActionType) => void;
}

const CardDeckContext = createContext<CardDeckContextValue | undefined>(undefined);

/* -------------------------------------------------------------------------------------------------
 * CardDeck Root
 * -----------------------------------------------------------------------------------------------*/
interface CardDeckRootProps<T> extends Omit<DivProps, "children"> {
  items: readonly T[];
  /** The key of an item. @default its `id` */
  by?: (item: T) => string;
  /** What a screen reader calls the card. */
  textValue: (item: T) => string;
  /** One `CardDeck.Card`. */
  children: (item: T) => Content;
  /** Below the pile: `CardDeck.Actions`. A function, because the buttons need the deck around them. */
  renderActions?: () => Content;
  /** In place of the pile when every card is gone. */
  renderEmptyState?: () => Content;
  /** The cards that are gone, the last one at the end: a signal, or a value with `onSwipedChange`. */
  swiped?: readonly SwipedCard[] | Signal<readonly SwipedCard[]> | (() => readonly SwipedCard[]);
  defaultSwiped?: readonly SwipedCard[];
  onSwipedChange?: (swiped: readonly SwipedCard[]) => void;
  /** A card was thrown, or a button did it. */
  onSwipe?: (key: string, direction: SwipeDirection) => void;
  /** The last card came back. */
  onUndo?: (key: string) => void;
  /** What a screen reader hears when another card is on top; `name` is `undefined` when none is left. */
  announcement?: (name: string | undefined, position: number, total: number) => string;
  /** Cards stay where they are. */
  isDisabled?: boolean;
  /** No vibration. */
  isSilent?: boolean;
}

const announce = (name: string | undefined, position: number, total: number): string =>
  name === undefined ? "No cards left" : `${name}, ${position} of ${total}`;

const CardDeckRoot = <T,>(props: CardDeckRootProps<T>): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "announcement",
    "by",
    "children",
    "class",
    "defaultSwiped",
    "isDisabled",
    "isSilent",
    "items",
    "onSwipe",
    "onSwipedChange",
    "onUndo",
    "renderActions",
    "renderEmptyState",
    "swiped",
    "textValue",
  ]);
  const stack = createRef<HTMLDivElement>();
  const keyOf = (item: T): string => (local.by ? local.by(item) : String((item as { id?: unknown }).id));
  const swiped = controllable<readonly SwipedCard[]>(accessorIfLive(local, "swiped") as CardDeckRootProps<T>["swiped"], local.defaultSwiped ?? [], (next) =>
    local.onSwipedChange?.(next),
  );
  /** Thrown cards that are still in sight. */
  const flying = signal<ReadonlySet<string>>(new Set());
  const gone = computed(() => new Map(swiped.value().map((card) => [card.key, card.direction])));
  const waiting = computed(() => local.items.filter((item) => !gone().has(keyOf(item))));
  const places = computed(
    () =>
      new Map(
        waiting()
          .slice(0, DEPTH)
          .map((item, place) => [keyOf(item), place]),
      ),
  );
  // In the order of the items, so a card never moves in the page while it flies.
  const shown = computed(() => local.items.filter((item) => places().has(keyOf(item)) || (gone().has(keyOf(item)) && flying().has(keyOf(item)))));
  const said = computed(() => {
    const [item] = waiting();
    const total = local.items.length;
    return (local.announcement ?? announce)(item === undefined ? undefined : local.textValue(item), total - waiting().length + 1, total);
  });

  let deck: CardDeckController | undefined;
  const attach = (): CardDeckController | undefined =>
    untrack(() => {
      const element = stack();
      if (!element) return undefined;
      if (deck) return deck;
      element.setAttribute("data-started", "");
      return (deck = attachCardDeck(element, {
        get isDisabled() {
          return untrack(() => local.isDisabled);
        },
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        onSwipe(key, direction) {
          flying.set(new Set(flying()).add(key));
          setControlledValue(swiped, [...controlledValue(swiped), { key, direction }]);
          local.onSwipe?.(key, direction);
        },
        onLeft(key) {
          const left = new Set(flying());
          left.delete(key);
          flying.set(left);
        },
      }));
    });
  clientEffect(() => void attach(), { when: "interaction" });
  onCleanup(() => deck?.destroy());

  const can = (action: CardDeckActionType): boolean => !local.isDisabled && (action === "undo" ? swiped.value().length > 0 : waiting().length > 0);
  const act = (action: CardDeckActionType): void =>
    untrack(() => {
      const controller = attach();
      if (!can(action)) return;
      if (action !== "undo") return controller?.swipe(action);
      const last = controlledValue(swiped);
      setControlledValue(swiped, last.slice(0, -1));
      local.onUndo?.(last[last.length - 1]!.key);
    });

  return (
    <div {...rest} class={composeSlotClassName(SLOTS.base, local.class)} data-slot="card-deck">
      <div ref={stack} class={SLOTS.stack()} data-slot="card-deck-stack" data-card-deck="" onPointerDown={(event) => attach()?.press(event)}>
        <For each={shown()} by={keyOf}>
          {(item) => {
            const key = untrack(() => keyOf(item()));
            const place = () => places().get(key);
            return (
              <div
                class={SLOTS.place()}
                role="group"
                aria-label={local.textValue(item())}
                tabIndex={-1}
                data-slot="card-deck-place"
                data-deck-card=""
                data-key={key}
                data-top={place() === 0 ? "" : undefined}
                data-gone={gone().get(key)}
                inert={place() !== 0}
                style={{ "--card-deck-place": String(place() ?? 0) }}
              >
                {local.children(item())}
              </div>
            );
          }}
        </For>
        <Show when={waiting().length === 0}>
          <div class={SLOTS.empty()} data-slot="card-deck-empty">
            {local.renderEmptyState?.()}
          </div>
        </Show>
      </div>
      <Provider token={CardDeckContext} value={{ can, act }}>
        {local.renderActions?.()}
      </Provider>
      <div role="status" style={visuallyHidden} data-slot="card-deck-status">
        {said()}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * CardDeck Card
 * -----------------------------------------------------------------------------------------------*/
interface CardDeckCardProps extends DivProps {}

const CardDeckCard = (props: CardDeckCardProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.card, local.class)} data-slot="card-deck-card" data-deck-face="">
      {local.children}
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * CardDeck Mark
 * -----------------------------------------------------------------------------------------------*/
interface CardDeckMarkProps extends Omit<JSX.IntrinsicElements["span"], "class" | "children" | "ref"> {
  class?: string;
  /** Shown while the card is pulled to this side. */
  side: SwipeDirection;
  /** An icon. */
  children?: Content;
}

const CardDeckMark = (props: CardDeckMarkProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "side"]);
  return (
    <span aria-hidden="true" {...rest} class={composeSlotClassName(SLOTS.mark, local.class)} data-slot="card-deck-mark" data-deck-mark={local.side}>
      {local.children}
    </span>
  );
};

/* -------------------------------------------------------------------------------------------------
 * CardDeck Actions
 * -----------------------------------------------------------------------------------------------*/
interface CardDeckActionsProps extends DivProps {}

const CardDeckActions = (props: CardDeckActionsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div role="group" {...rest} class={composeSlotClassName(SLOTS.actions, local.class)} data-slot="card-deck-actions">
      {local.children}
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * CardDeck Action
 * -----------------------------------------------------------------------------------------------*/
interface CardDeckActionProps extends Omit<JSX.IntrinsicElements["button"], "class" | "children" | "ref" | "onClick" | "disabled" | "type"> {
  class?: string;
  /** Throw the top card to the left or the right, or bring the last one back. */
  action: CardDeckActionType;
  /** What it means here: "Skip", "Save", "Undo". */
  "aria-label": string;
  /** An icon. */
  children?: Content;
}

const CardDeckAction = (props: CardDeckActionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["action", "children", "class"]);
  const context = useContext(CardDeckContext)!;
  // `aria-disabled`: the button that threw the last card keeps the focus.
  return (
    <button
      type="button"
      {...rest}
      class={composeSlotClassName(SLOTS.action, local.class)}
      data-slot="card-deck-action"
      data-action={local.action}
      aria-disabled={context.can(local.action) ? undefined : "true"}
      onClick={() => context.act(local.action)}
    >
      {local.children}
    </button>
  );
};

export { CardDeckRoot, CardDeckCard, CardDeckMark, CardDeckActions, CardDeckAction };
export type { CardDeckRootProps, CardDeckCardProps, CardDeckMarkProps, CardDeckActionsProps, CardDeckActionProps, CardDeckActionType, SwipedCard };
