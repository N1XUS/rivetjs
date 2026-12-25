import "../../../out/swipe-actions.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const swipeActionsVariants = tv({
  defaultVariants: {
    color: "default",
  },
  slots: {
    action: "swipe-actions__action",
    actionLabel: "swipe-actions__action-label",
    base: "swipe-actions",
    content: "swipe-actions__content",
    side: "swipe-actions__side",
  },
  variants: {
    color: {
      accent: {
        action: "swipe-actions__action--accent",
      },
      danger: {
        action: "swipe-actions__action--danger",
      },
      default: {
        action: "swipe-actions__action--default",
      },
      success: {
        action: "swipe-actions__action--success",
      },
      warning: {
        action: "swipe-actions__action--warning",
      },
    },
  },
});

export type SwipeActionsVariants = VariantProps<typeof swipeActionsVariants>;
