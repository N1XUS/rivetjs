import "../../../out/effect.css";
import "../../../out/dot-matrix.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const dotMatrixVariants = tv({
  slots: {
    base: "effect dot-matrix",
  },
});

export type DotMatrixVariants = VariantProps<typeof dotMatrixVariants>;
