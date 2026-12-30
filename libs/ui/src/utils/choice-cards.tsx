// What `CheckboxButtonGroup` and `RadioButtonGroup` have in common: the class of a card, its corner mark, icon and words.
import { createContext, useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import { composeSlotClassName, composeTwRenderProps } from "./compose.tsx";
import { dom } from "./dom.tsx";
import { hasLiveProp, liveClass, splitLive } from "./live.tsx";

/** The class of one part, as `tv` hands it out. */
type SlotClass = (args?: { class?: string }) => string;

/** The classes of all parts of a group for one look. */
type CardSlots = Record<"base" | "field" | "indicator" | "item" | "itemContent" | "itemIcon", SlotClass>;

/** How the cards stand: side by side, or as rows over the full width. */
type CardLayout = "block" | "inline";

/** Gives the classes of all parts for a layout. Each group has its own. */
type CardSlotsFor = (layout: CardLayout | undefined) => CardSlots;

/** What a group shares with its cards. Empty for parts that stand outside of one. */
export interface ChoiceCards {
  /** Set inside of a group, so a part can tell that it has one around it. */
  inGroup?: true;
  /** How the cards stand: side by side, or as rows over the full width. */
  layout?: CardLayout;
}

/** Connects a group with the cards inside. */
export const ChoiceCardsContext = createContext<ChoiceCards>({});

/** What a card shares with the parts in it. */
export interface ChoiceCard {
  /** What the card knows of itself: chosen, pressed, under the pointer, in focus. */
  state?: unknown;
}

/** Hands the state of a card to its corner mark, which may draw itself from it. */
export const ChoiceCardContext = createContext<ChoiceCard>({});

/** Gives what a group shares with its cards. A getter only when `layout` is live, so plain cards keep a plain class. */
export function sharedLayout(local: { layout?: CardLayout }): ChoiceCards {
  if (!hasLiveProp(local, ["layout"])) return { inGroup: true, layout: local.layout };
  return {
    inGroup: true,
    /** Read by the parts when asked, so a live prop changes them in place. */
    get layout() {
      return local.layout;
    },
  };
}

/** Gives a group or a card its class, ours and the app's together: `cardClass(local, cards, slotsFor, "item")`. */
export function cardClass<V>(local: { class?: unknown }, cards: ChoiceCards, slotsFor: CardSlotsFor, part: "base" | "item"): string | ((values: V) => string) {
  /** The class for the layout the group has now. */
  const classOf = () => composeTwRenderProps(local.class as never, slotsFor(cards.layout)[part]()) as string | ((values: V) => string);
  return liveClass<V>(hasLiveProp(local, ["class"]) || hasLiveProp(cards, ["layout"]), classOf);
}

/** Props of the corner mark, where `V` is what the card knows of itself. */
interface CardMarkProps<V> extends Omit<JSX.IntrinsicElements["span"], "children" | "class"> {
  /** A mark of yours in place of ours. A function gets the state of the card. */
  children?: Content | ((values: V) => Content);
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Makes the corner mark: `cardMark<State>("radio-button-group-indicator", slotsFor, () => <span />)`. */
export const cardMark =
  <V,>(dataSlot: string, slotsFor: CardSlotsFor, ourMark: (state: V | undefined) => Content) =>
  (props: CardMarkProps<V>): JSX.Element => {
    const [local, rest] = splitLive(props, ["children", "class"]);
    const cards = useContext(ChoiceCardsContext);
    const card = useContext(ChoiceCardContext);
    const state = card.state as V | undefined;
    const children = local.children;
    /** The mark of the app, or what its function gives for the state of the card. */
    const content = () =>
      typeof children === "function" && !isSlot(children) ? (children as (values: V) => Content)(state ?? ({} as V)) : (children as Content);

    return (
      <dom.span
        aria-hidden="true"
        {...(rest as {})}
        class={composeSlotClassName(slotsFor(cards.layout).indicator, local.class)}
        data-slot={dataSlot}
        data-custom={children != null || undefined}
      >
        {children != null ? content() : ourMark(state)}
      </dom.span>
    );
  };

/** Props of the icon or the words of a card. */
interface CardPartProps extends Omit<JSX.IntrinsicElements["span"], "children" | "class"> {
  /** What stands in this part: an icon, or a `Label` and a `Description`. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Makes the icon or the words of a card: `cardPart("itemIcon", "radio-button-group-item-icon", slotsFor)`. */
export const cardPart =
  (part: "itemContent" | "itemIcon", dataSlot: string, slotsFor: CardSlotsFor) =>
  (props: CardPartProps): JSX.Element => {
    const [local, rest] = splitLive(props, ["children", "class"]);
    const cards = useContext(ChoiceCardsContext);

    return (
      <dom.span
        aria-hidden={part === "itemIcon" ? "true" : undefined}
        {...(rest as {})}
        class={composeSlotClassName(slotsFor(cards.layout)[part], local.class)}
        data-slot={dataSlot}
      >
        {local.children}
      </dom.span>
    );
  };
