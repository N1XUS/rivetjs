// Classes of CheckboxButtonGroup (`layout` inline / block).
// Rivet: loaded before this component's stylesheet: rules here override it at equal specificity (TWEAKS.md TW-121).
import "../../../out/label.css";
import "../../../out/checkbox-button-group.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const checkboxButtonGroupVariants = tv({
  defaultVariants: {
    layout: "inline",
  },
  slots: {
    base: "checkbox-button-group",
    field: "checkbox-button-group__field",
    indicator: "checkbox-button-group__indicator",
    item: "checkbox-button-group__item",
    itemContent: "checkbox-button-group__item-content",
    itemIcon: "checkbox-button-group__item-icon",
  },
  variants: {
    layout: {
      inline: {
        base: "checkbox-button-group--inline",
      },
      block: {
        base: "checkbox-button-group--block",
      },
    },
  },
});

export type CheckboxButtonGroupVariants = VariantProps<typeof checkboxButtonGroupVariants>;
