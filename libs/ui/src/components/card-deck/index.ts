import { CardDeckAction, CardDeckActions, CardDeckCard, CardDeckMark, CardDeckRoot } from "./card-deck.tsx";
import type { CardDeckActionProps, CardDeckActionsProps, CardDeckCardProps, CardDeckMarkProps, CardDeckRootProps } from "./card-deck.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const CardDeck = Object.assign(CardDeckRoot, {
  Root: CardDeckRoot,
  Card: CardDeckCard,
  Mark: CardDeckMark,
  Actions: CardDeckActions,
  Action: CardDeckAction,
});

export type CardDeck<T = unknown> = {
  Props: CardDeckRootProps<T>;
  RootProps: CardDeckRootProps<T>;
  CardProps: CardDeckCardProps;
  MarkProps: CardDeckMarkProps;
  ActionsProps: CardDeckActionsProps;
  ActionProps: CardDeckActionProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { CardDeckRoot, CardDeckCard, CardDeckMark, CardDeckActions, CardDeckAction } from "./card-deck.tsx";
export type {
  CardDeckRootProps,
  CardDeckRootProps as CardDeckProps,
  CardDeckCardProps,
  CardDeckMarkProps,
  CardDeckActionsProps,
  CardDeckActionProps,
  CardDeckActionType,
  SwipedCard,
} from "./card-deck.tsx";
export type { SwipeDirection } from "@rivetjs/cdk/card-deck";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { cardDeckVariants } from "../../../styles/src/components/card-deck/index.ts";

export type { CardDeckVariants } from "../../../styles/src/components/card-deck/index.ts";
