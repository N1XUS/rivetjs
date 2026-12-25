import "../../../out/live-pill.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const livePillVariants = tv({
  defaultVariants: {
    color: "default",
  },
  slots: {
    action: "live-pill__action",
    base: "live-pill",
    clip: "live-pill__clip",
    item: "live-pill__item",
    part: "live-pill__part",
    press: "live-pill__press",
    scene: "live-pill__scene",
    shapes: "live-pill__shapes",
    status: "live-pill__status",
    surface: "live-pill__surface",
  },
  variants: {
    color: {
      accent: {
        action: "live-pill__action--accent",
      },
      danger: {
        action: "live-pill__action--danger",
      },
      default: {
        action: "live-pill__action--default",
      },
      success: {
        action: "live-pill__action--success",
      },
    },
  },
});

export type LivePillVariants = VariantProps<typeof livePillVariants>;
