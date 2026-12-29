import { CardDeckAction, CardDeckActions } from "./actions.tsx";
import type { CardDeckActionProps, CardDeckActionsProps } from "./actions.tsx";
import { CardDeckCard, CardDeckMark } from "./card.tsx";
import type { CardDeckCardProps, CardDeckMarkProps } from "./card.tsx";
import { CardDeckRoot } from "./root.tsx";
import type { CardDeckRootProps } from "./root.tsx";
import { CardDeckStack } from "./stack.tsx";
import type { CardDeckStackProps } from "./stack.tsx";

/** A pile of cards that are thrown left or right. */
export const CardDeck = Object.assign(CardDeckRoot, {
  Root: CardDeckRoot,
  Stack: CardDeckStack,
  Card: CardDeckCard,
  Mark: CardDeckMark,
  Actions: CardDeckActions,
  Action: CardDeckAction,
});

/** The props of all parts under one name, for apps that wrap them. */
export type CardDeck<T = unknown> = {
  /** Those of the deck, for the short way to write it. */
  Props: CardDeckRootProps<T>;
  /** Those of the deck, under the name of its part. */
  RootProps: CardDeckRootProps<T>;
  /** Those of the pile in a layout of your own. */
  StackProps: CardDeckStackProps<T>;
  /** Those of the face of a card. */
  CardProps: CardDeckCardProps;
  /** Those of a mark on a card. */
  MarkProps: CardDeckMarkProps;
  /** Those of the row of buttons. */
  ActionsProps: CardDeckActionsProps;
  /** Those of one button in it. */
  ActionProps: CardDeckActionProps;
};

export { cardDeckVariants } from "../../../styles/src/components/card-deck/index.ts";
export type { CardDeckVariants } from "../../../styles/src/components/card-deck/index.ts";
export * from "./actions.tsx";
export * from "./card.tsx";
export { useCardDeck } from "./context.ts";
export type { CardDeckActionType, CardDeckItemState, CardDeckState, SwipedCard } from "./context.ts";
export * from "./root.tsx";
export type { CardDeckRootProps as CardDeckProps } from "./root.tsx";
export * from "./stack.tsx";
export type { SwipeDirection } from "@rivetjs/cdk/card-deck";
