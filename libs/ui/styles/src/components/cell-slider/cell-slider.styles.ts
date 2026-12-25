import "../../../out/cell-slider.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const cellSliderVariants = tv({
  defaultVariants: {
    shape: "row",
    variant: "default",
  },
  slots: {
    asked: "cell-slider__asked",
    base: "cell-slider",
    fill: "cell-slider__fill",
    grip: "cell-slider__grip",
    gripFrame: "cell-slider__grip-frame",
    icon: "cell-slider__icon",
    level: "cell-slider__level",
    levels: "cell-slider__levels",
    label: "cell-slider__label",
    output: "cell-slider__output",
    thumb: "cell-slider__thumb",
    track: "cell-slider__track",
  },
  variants: {
    shape: {
      row: {},
      square: {
        base: "cell-slider--square",
      },
    },
    variant: {
      default: {
        base: "cell-slider--default",
      },
      secondary: {
        base: "cell-slider--secondary",
      },
    },
  },
});

export type CellSliderVariants = VariantProps<typeof cellSliderVariants>;
