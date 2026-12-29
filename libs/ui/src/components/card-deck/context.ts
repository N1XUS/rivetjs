import type { CardDeckController, SwipeDirection } from "@rivetjs/cdk/card-deck";
import { createContext, useContext } from "@rivetjs/reactivity";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

/** A card that is gone, and the side it went to. */
export interface SwipedCard {
  /** The key of its item, as `by` gives it. */
  key: string;
  /** The side of the screen it left on. */
  direction: SwipeDirection;
}

/** What a button of the deck can do. */
export type CardDeckActionType = SwipeDirection | "undo";

/** What `useCardDeck()` gives: for buttons and counters anywhere inside of the deck. */
export interface CardDeckState {
  /** There is a card to throw, or one to bring back. */
  can: (action: CardDeckActionType) => boolean;
  /** Throws the top card, or brings the last one back. */
  act: (action: CardDeckActionType) => void;
  /** Which card is on top, from `1`. */
  position: () => number;
  /** How many cards there are, with those that are gone. */
  total: () => number;
  /** The key of the card on top; `undefined` when none is left. */
  top: () => string | undefined;
}

/** What the function that draws a card gets beside the item. */
export interface CardDeckItemState {
  /** Whether it is the one that can be thrown. */
  isTop: () => boolean;
  /** Its place in the pile: `0` on top, then `1` and `2`. */
  place: () => number;
  /** Throws the top card, or brings the last one back. */
  act: (action: CardDeckActionType) => void;
}

/** Draws one item of the deck. The item is a function, so that a new price shows in the card that is there. */
export type CardDeckRenderItem<T> = (item: () => T, state: CardDeckItemState) => Content;

/** What the root shares with its parts, more than an app gets. */
interface CardDeckContextValue {
  /** What an app gets with `useCardDeck()`. */
  state: CardDeckState;
  /** Starts the motion of the pile that is on the page now. */
  attach: () => CardDeckController | undefined;
  /** The items whose cards are on the page. */
  shown: () => readonly unknown[];
  /** Gives the key of an item. */
  keyOf: (item: unknown) => string;
  /** Gives the name of an item for a screen reader. */
  nameOf: (item: unknown) => string;
  /** Gives the place of a card in the pile; `undefined` when it is gone. */
  placeOf: (key: string) => number | undefined;
  /** Gives the side a card went to; `undefined` while it is in the pile. */
  goneOf: (key: string) => SwipeDirection | undefined;
  /** Whether every card is gone. */
  isEmpty: () => boolean;
  /** Draws what the app shows in place of the pile. */
  empty: () => Content;
}

export const CardDeckContext = createContext<CardDeckContextValue | undefined>(undefined);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useDeck = (part: string): CardDeckContextValue => {
  const deck = useContext(CardDeckContext);
  if (!deck) throw new Error(`${part} outside CardDeck`);
  return deck;
};

/** The deck around: its buttons, and which card is on top. */
export const useCardDeck = (): CardDeckState => useDeck("useCardDeck").state;
