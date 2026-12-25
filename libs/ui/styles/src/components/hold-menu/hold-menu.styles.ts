import "../../../out/hold-menu.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const holdMenuVariants = tv({
  defaultVariants: {
    color: "default",
  },
  slots: {
    backdrop: "hold-menu__backdrop",
    item: "hold-menu__item",
    itemLabel: "hold-menu__item-label",
    layer: "hold-menu__layer",
    menu: "hold-menu",
    trigger: "hold-menu__trigger",
  },
  variants: {
    color: {
      danger: {
        item: "hold-menu__item--danger",
      },
      default: {
        item: "hold-menu__item--default",
      },
    },
  },
});

export type HoldMenuVariants = VariantProps<typeof holdMenuVariants>;
