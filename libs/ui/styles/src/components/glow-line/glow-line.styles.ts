import "../../../out/effect.css";
import "../../../out/glow-line.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const glowLineVariants = tv({
  slots: {
    base: "effect glow-line",
  },
});

export type GlowLineVariants = VariantProps<typeof glowLineVariants>;
