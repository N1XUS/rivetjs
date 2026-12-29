// Classes of RadioButtonGroup (`layout` inline / block).
// Rivet: loaded before this component's stylesheet: rules here override it at equal specificity (TWEAKS.md TW-121).
import "../../../out/label.css";
import "../../../out/radio-button-group.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const radioButtonGroupVariants = tv({
  defaultVariants: {
    layout: "inline",
  },
  slots: {
    base: "radio-button-group",
    field: "radio-button-group__field",
    indicator: "radio-button-group__indicator",
    item: "radio-button-group__item",
    itemContent: "radio-button-group__item-content",
    itemIcon: "radio-button-group__item-icon",
  },
  variants: {
    layout: {
      inline: {
        base: "radio-button-group--inline",
      },
      block: {
        base: "radio-button-group--block",
      },
    },
  },
});

export type RadioButtonGroupVariants = VariantProps<typeof radioButtonGroupVariants>;
