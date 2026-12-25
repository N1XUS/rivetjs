import "../../../out/effect.css";
import "../../../out/aurora.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const auroraVariants = tv({
  slots: {
    base: "effect aurora",
  },
});

export type AuroraVariants = VariantProps<typeof auroraVariants>;
