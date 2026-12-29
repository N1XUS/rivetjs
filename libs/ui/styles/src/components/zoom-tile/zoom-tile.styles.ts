import "../../../out/zoom-tile.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const zoomTileVariants = tv({
  slots: {
    backdrop: "zoom-tile__backdrop",
    base: "zoom-tile",
    content: "zoom-tile__content",
    handle: "zoom-tile__handle",
    layer: "zoom-tile__layer",
    overlay: "zoom-tile__overlay",
  },
});

export type ZoomTileVariants = VariantProps<typeof zoomTileVariants>;
