import "../../../out/index-rail.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const indexRailVariants = tv({
  slots: {
    base: "index-rail",
    dot: "index-rail__dot",
    label: "index-rail__label",
    letter: "index-rail__letter",
    watch: "index-rail__watch",
  },
});

export type IndexRailVariants = VariantProps<typeof indexRailVariants>;
