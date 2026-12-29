// Classes of CellSwitch, a settings row: label at the start, switch at the end, the whole row toggles (default / secondary).
import "../../../out/label.css";
import "../../../out/switch.css";
import "../../../out/cell-switch.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const cellSwitchVariants = tv({
  defaultVariants: {
    variant: "default",
  },
  slots: {
    base: "cell-switch",
    control: "cell-switch__control",
    description: "cell-switch__description",
    label: "cell-switch__label",
    trigger: "cell-switch__trigger",
  },
  variants: {
    variant: {
      default: {
        trigger: "cell-switch__trigger--default",
      },
      secondary: {
        base: "cell-switch--secondary",
        control: "cell-switch__control--secondary",
        trigger: "cell-switch__trigger--secondary",
      },
    },
  },
});

export type CellSwitchVariants = VariantProps<typeof cellSwitchVariants>;
