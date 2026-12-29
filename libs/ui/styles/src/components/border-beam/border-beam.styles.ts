import "../../../out/effect.css";
import "../../../out/border-beam.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const borderBeamVariants = tv({
  slots: {
    base: "effect effect-beam",
    canvas: "effect__canvas",
    glow: "effect-beam__glow",
    line: "effect-beam__line",
    lineLight: "effect-beam__line-light",
    ring: "effect-beam__ring",
  },
});

export type BorderBeamVariants = VariantProps<typeof borderBeamVariants>;
