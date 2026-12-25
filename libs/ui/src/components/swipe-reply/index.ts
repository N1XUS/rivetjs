import { SwipeReplyQuote, SwipeReplyRoot } from "./swipe-reply.tsx";
import type { SwipeReplyLabels, SwipeReplyQuoteProps, SwipeReplyReaction, SwipeReplyRootProps } from "./swipe-reply.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const SwipeReply = Object.assign(SwipeReplyRoot, {
  Root: SwipeReplyRoot,
  Quote: SwipeReplyQuote,
});

export type SwipeReply = {
  Props: SwipeReplyRootProps;
  RootProps: SwipeReplyRootProps;
  QuoteProps: SwipeReplyQuoteProps;
  Reaction: SwipeReplyReaction;
  Labels: SwipeReplyLabels;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { SwipeReplyRoot, SwipeReplyQuote } from "./swipe-reply.tsx";
export type {
  SwipeReplyRootProps,
  SwipeReplyRootProps as SwipeReplyProps,
  SwipeReplyQuoteProps,
  SwipeReplyReaction,
  SwipeReplyLabels,
} from "./swipe-reply.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { swipeReplyVariants } from "../../../styles/src/components/swipe-reply/index.ts";

export type { SwipeReplyVariants } from "../../../styles/src/components/swipe-reply/index.ts";
