import "../../../out/effect.css";
import "../../../out/veil.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const veilVariants = tv({
  slots: {
    base: "effect veil",
  },
});

export type VeilVariants = VariantProps<typeof veilVariants>;
