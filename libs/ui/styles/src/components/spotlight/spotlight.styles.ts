import "../../../out/effect.css";
import "../../../out/spotlight.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const spotlightVariants = tv({
  slots: {
    base: "effect spotlight",
  },
});

export type SpotlightVariants = VariantProps<typeof spotlightVariants>;
