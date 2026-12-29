import "../../../out/label.css";
import "../../../out/value-bubble.css";
import "../../../out/slider.css";
import "../../../out/effort-slider.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const effortSliderVariants = tv({
  slots: {
    badge: "effort-slider__badge",
    badgeSlot: "effort-slider__badge-slot",
    base: "effort-slider",
    header: "effort-slider__header",
    hint: "effort-slider__hint",
    knob: "effort-slider__knob",
    label: "effort-slider__label",
    light: "effort-slider__light",
    shine: "effort-slider__shine",
    star: "effort-slider__star",
    track: "effort-slider__track",
    value: "effort-slider__value effort-light-text",
  },
});

export type EffortSliderVariants = VariantProps<typeof effortSliderVariants>;
