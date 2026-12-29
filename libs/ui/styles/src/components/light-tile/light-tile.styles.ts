import "../../../out/light-tile.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const lightTileVariants = tv({
  slots: {
    base: "light-tile",
  },
});

export type LightTileVariants = VariantProps<typeof lightTileVariants>;
