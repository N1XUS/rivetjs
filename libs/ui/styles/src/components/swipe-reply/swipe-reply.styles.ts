import "../../../out/swipe-reply.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const swipeReplyVariants = tv({
  defaultVariants: {
    isOwn: false,
  },
  slots: {
    action: "swipe-reply__action",
    actions: "swipe-reply__actions",
    arrow: "swipe-reply__arrow",
    badge: "swipe-reply__badge",
    badgeSpot: "swipe-reply__badge-spot",
    bar: "swipe-reply__bar",
    base: "swipe-reply",
    content: "swipe-reply__content",
    count: "swipe-reply__count",
    countIcon: "swipe-reply__count-icon",
    counts: "swipe-reply__counts",
    icon: "swipe-reply__icon",
    pill: "swipe-reply__pill",
    plate: "swipe-reply__plate",
    quote: "swipe-reply__quote",
    quoteAuthor: "swipe-reply__quote-author",
    quoteBody: "swipe-reply__quote-body",
    quoteBox: "swipe-reply__quote-box",
    quoteDismiss: "swipe-reply__quote-dismiss",
    quoteIcon: "swipe-reply__quote-icon",
    quoteText: "swipe-reply__quote-text",
    reaction: "swipe-reply__reaction",
  },
  variants: {
    isOwn: {
      true: {
        base: "swipe-reply--own",
      },
    },
  },
});

export type SwipeReplyVariants = VariantProps<typeof swipeReplyVariants>;
