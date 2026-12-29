import "../../../out/ruler-slider.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const rulerSliderVariants = tv({
  defaultVariants: {
    size: "md",
  },
  slots: {
    base: "ruler-slider",
    input: "ruler-slider__input",
    label: "ruler-slider__label",
    major: "ruler-slider__marks ruler-slider__marks--major",
    mark: "ruler-slider__mark",
    minor: "ruler-slider__marks ruler-slider__marks--minor",
    needle: "ruler-slider__needle",
    number: "ruler-slider__number",
    scale: "ruler-slider__scale",
    tape: "ruler-slider__tape",
    unit: "ruler-slider__unit",
    value: "ruler-slider__value",
    window: "ruler-slider__window",
  },
  variants: {
    size: {
      md: {
        base: "ruler-slider--md",
      },
      sm: {
        base: "ruler-slider--sm",
      },
    },
  },
});

export type RulerSliderVariants = VariantProps<typeof rulerSliderVariants>;
