import "../../../out/select-grid.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const selectGridVariants = tv({
  slots: {
    base: "select-grid",
    check: "select-grid__check",
    item: "select-grid__item",
    media: "select-grid__media",
  },
});

export type SelectGridVariants = VariantProps<typeof selectGridVariants>;
