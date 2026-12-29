import "../../../out/text-swap.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const textSwapVariants = tv({
  slots: {
    base: "swap-text",
  },
});

export type TextSwapVariants = VariantProps<typeof textSwapVariants>;
