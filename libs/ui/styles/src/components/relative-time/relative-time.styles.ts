import "../../../out/relative-time.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const relativeTimeVariants = tv({
  slots: {
    base: "relative-time",
  },
});

export type RelativeTimeVariants = VariantProps<typeof relativeTimeVariants>;
