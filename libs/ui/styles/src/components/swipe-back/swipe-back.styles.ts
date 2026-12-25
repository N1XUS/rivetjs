import "../../../out/swipe-back.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const swipeBackVariants = tv({
  defaultVariants: {
    variant: "plain",
  },
  slots: {
    base: "swipe-back",
    button: "swipe-back__button",
    dim: "swipe-back__dim",
    layer: "swipe-back__layer",
    page: "swipe-back__page",
    under: "swipe-back__under",
  },
  variants: {
    variant: {
      overlay: {
        button: "swipe-back__button--overlay",
      },
      plain: {
        button: "swipe-back__button--plain",
      },
    },
  },
});

export type SwipeBackVariants = VariantProps<typeof swipeBackVariants>;
