import "../../../out/hold-button.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const holdButtonVariants = tv({
  defaultVariants: {
    color: "danger",
    isFullWidth: false,
    size: "md",
    variant: "fill",
  },
  slots: {
    arc: "hold-button__arc",
    base: "hold-button",
    done: "hold-button__done",
    doneLabel: "hold-button__done-label",
    fill: "hold-button__fill",
    fillContent: "hold-button__fill-content",
    hint: "hold-button__hint",
    label: "hold-button__label",
    labels: "hold-button__labels",
    ring: "hold-button__ring",
    status: "hold-button__status",
  },
  variants: {
    color: {
      accent: {
        base: "hold-button--accent",
      },
      danger: {
        base: "hold-button--danger",
      },
      default: {
        base: "hold-button--default",
      },
      success: {
        base: "hold-button--success",
      },
      warning: {
        base: "hold-button--warning",
      },
    },
    isFullWidth: {
      false: {},
      true: {
        base: "hold-button--full-width",
      },
    },
    size: {
      lg: {
        base: "hold-button--lg",
      },
      md: {
        base: "hold-button--md",
      },
      sm: {
        base: "hold-button--sm",
      },
    },
    variant: {
      fill: {
        base: "hold-button--fill",
      },
      ring: {
        base: "hold-button--ring",
      },
    },
  },
});

export type HoldButtonVariants = VariantProps<typeof holdButtonVariants>;
