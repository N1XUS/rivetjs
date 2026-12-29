// Rivet-authored: a compact pill stepper (`size` sm / md / lg).
import "../../../out/value-bubble.css";
import "../../../out/number-stepper.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const numberStepperVariants = tv({
  defaultVariants: {
    size: "md",
  },
  slots: {
    base: "number-stepper",
    decrementButton: "number-stepper__button number-stepper__decrement-button",
    display: "number-stepper__display",
    group: "number-stepper__group",
    incrementButton: "number-stepper__button number-stepper__increment-button",
    input: "number-stepper__input",
    sizer: "number-stepper__sizer",
    track: "number-stepper__track",
    value: "number-stepper__value",
  },
  variants: {
    size: {
      lg: {
        base: "number-stepper--lg",
      },
      md: {
        base: "number-stepper--md",
      },
      sm: {
        base: "number-stepper--sm",
      },
    },
  },
});

export type NumberStepperVariants = VariantProps<typeof numberStepperVariants>;
