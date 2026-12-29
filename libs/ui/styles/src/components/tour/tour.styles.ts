import "../../../out/tour.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const tourVariants = tv({
  slots: {
    actions: "tour__actions",
    back: "tour__back",
    base: "tour",
    close: "tour__close",
    content: "tour__content",
    dot: "tour__dot",
    dots: "tour__dots",
    light: "tour__light",
    next: "tour__next",
    note: "tour__note",
    step: "tour__step",
    text: "tour__text",
    title: "tour__title",
  },
});

export type TourVariants = VariantProps<typeof tourVariants>;
