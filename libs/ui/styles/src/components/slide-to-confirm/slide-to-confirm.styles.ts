import "../../../out/slide-to-confirm.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const slideToConfirmVariants = tv({
  defaultVariants: {
    color: "accent",
  },
  slots: {
    action: "slide-to-confirm__action",
    actionLabel: "slide-to-confirm__action-label",
    bar: "slide-to-confirm__bar",
    base: "slide-to-confirm",
    arrow: "slide-to-confirm__arrow",
    check: "slide-to-confirm__check",
    content: "slide-to-confirm__content",
    doneIcon: "slide-to-confirm__done-icon",
    end: "slide-to-confirm__end",
    fill: "slide-to-confirm__fill",
    glow: "slide-to-confirm__glow",
    half: "slide-to-confirm__half",
    hint: "slide-to-confirm__hint",
    label: "slide-to-confirm__label",
    result: "slide-to-confirm__result",
    resultLabel: "slide-to-confirm__result-label",
    row: "slide-to-confirm__row",
    spinner: "slide-to-confirm__spinner",
    status: "slide-to-confirm__status",
    text: "slide-to-confirm__text",
    thumb: "slide-to-confirm__thumb",
    window: "slide-to-confirm__window",
  },
  variants: {
    color: {
      accent: {
        base: "slide-to-confirm--accent",
      },
      danger: {
        base: "slide-to-confirm--danger",
      },
      default: {
        base: "slide-to-confirm--default",
      },
      success: {
        base: "slide-to-confirm--success",
      },
    },
  },
});

export type SlideToConfirmVariants = VariantProps<typeof slideToConfirmVariants>;
