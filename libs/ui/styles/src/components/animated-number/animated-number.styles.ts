import "../../../out/animated-number.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const animatedNumberVariants = tv({
  slots: {
    base: "animated-number",
    prefix: "animated-number__prefix",
    suffix: "animated-number__suffix",
    value: "animated-number__value",
  },
});

export type AnimatedNumberVariants = VariantProps<typeof animatedNumberVariants>;
