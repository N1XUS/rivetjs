import {
  SwipeReplyAction,
  SwipeReplyActions,
  SwipeReplyReactButton,
  SwipeReplyReplyButton,
} from "./actions.tsx";
import type { SwipeReplyActionProps, SwipeReplyActionsProps } from "./actions.tsx";
import { SwipeReplyBadge } from "./badge.tsx";
import type { SwipeReplyBadgeProps } from "./badge.tsx";
import { SwipeReplyBar, SwipeReplyMore, SwipeReplyReactionButton, SwipeReplyReactions } from "./bar.tsx";
import type { SwipeReplyBarProps, SwipeReplyReactionProps, SwipeReplyReactionsProps } from "./bar.tsx";
import { SwipeReplyCount, SwipeReplyCounts } from "./counts.tsx";
import type { SwipeReplyCountProps, SwipeReplyCountsProps } from "./counts.tsx";
import type { SwipeReplyLabels } from "./labels.ts";
import type { SwipeReplyButtonProps } from "./props.ts";
import {
  SwipeReplyQuoteAuthor,
  SwipeReplyQuoteBody,
  SwipeReplyQuoteDismiss,
  SwipeReplyQuoteIcon,
  SwipeReplyQuoteText,
} from "./quote-parts.tsx";
import type {
  SwipeReplyQuoteBodyProps,
  SwipeReplyQuoteIconProps,
  SwipeReplyQuoteLineProps,
} from "./quote-parts.tsx";
import { SwipeReplyQuote } from "./quote.tsx";
import type { SwipeReplyQuoteProps } from "./quote.tsx";
import type { SwipeReplyReaction } from "./reactions.ts";
import { SwipeReplyRoot } from "./root.tsx";
import type { SwipeReplyRootProps } from "./root.tsx";

/** A chat message that is pulled aside to answer it and held for reactions. */
export const SwipeReply = Object.assign(SwipeReplyRoot, {
  Root: SwipeReplyRoot,
  Badge: SwipeReplyBadge,
  Counts: SwipeReplyCounts,
  Count: SwipeReplyCount,
  Actions: SwipeReplyActions,
  Action: SwipeReplyAction,
  ReplyButton: SwipeReplyReplyButton,
  ReactButton: SwipeReplyReactButton,
  Bar: SwipeReplyBar,
  Reactions: SwipeReplyReactions,
  Reaction: SwipeReplyReactionButton,
  More: SwipeReplyMore,
  Quote: SwipeReplyQuote,
  QuoteIcon: SwipeReplyQuoteIcon,
  QuoteBody: SwipeReplyQuoteBody,
  QuoteAuthor: SwipeReplyQuoteAuthor,
  QuoteText: SwipeReplyQuoteText,
  QuoteDismiss: SwipeReplyQuoteDismiss,
});

/** The props of all parts by name, such as `SwipeReply["RootProps"]`, with the types of a reaction and the words. */
export type SwipeReply = {
  Props: SwipeReplyRootProps;
  RootProps: SwipeReplyRootProps;
  BadgeProps: SwipeReplyBadgeProps;
  CountsProps: SwipeReplyCountsProps;
  CountProps: SwipeReplyCountProps;
  ActionsProps: SwipeReplyActionsProps;
  ActionProps: SwipeReplyActionProps;
  ButtonProps: SwipeReplyButtonProps;
  BarProps: SwipeReplyBarProps;
  ReactionsProps: SwipeReplyReactionsProps;
  ReactionProps: SwipeReplyReactionProps;
  QuoteProps: SwipeReplyQuoteProps;
  QuoteIconProps: SwipeReplyQuoteIconProps;
  QuoteBodyProps: SwipeReplyQuoteBodyProps;
  QuoteLineProps: SwipeReplyQuoteLineProps;
  /** One reaction that people can put on a message. */
  Reaction: SwipeReplyReaction;
  /** The words around a message, to replace with yours. */
  Labels: SwipeReplyLabels;
};

export { swipeReplyVariants } from "../../../styles/src/components/swipe-reply/index.ts";
export type { SwipeReplyVariants } from "../../../styles/src/components/swipe-reply/index.ts";
export * from "./actions.tsx";
export * from "./badge.tsx";
export * from "./bar.tsx";
export { useSwipeReply } from "./context.ts";
export type { SwipeReplyState } from "./context.ts";
export * from "./counts.tsx";
export type { SwipeReplyLabels, SwipeReplyQuoteLabels } from "./labels.ts";
export type { SwipeReplyButtonProps } from "./props.ts";
export * from "./quote-parts.tsx";
export * from "./quote.tsx";
export type { SwipeReplyReactionState } from "./reaction-icon.tsx";
export type { SwipeReplyReaction } from "./reactions.ts";
export * from "./root.tsx";
export type { SwipeReplyRootProps as SwipeReplyProps } from "./root.tsx";
