import "../../../out/radial-dial.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const radialDialVariants = tv({
  defaultVariants: {
    size: "md",
  },
  slots: {
    base: "radial-dial",
    below: "radial-dial__below",
    disc: "radial-dial__disc",
    handle: "radial-dial__handle",
    input: "radial-dial__input",
    label: "radial-dial__label",
    mark: "radial-dial__mark",
    middle: "radial-dial__middle",
    number: "radial-dial__number",
    place: "radial-dial__place",
    readout: "radial-dial__readout",
    scale: "radial-dial__scale",
    small: "radial-dial__small",
    unit: "radial-dial__unit",
    wheel: "radial-dial__wheel",
  },
  variants: {
    size: {
      md: {
        base: "radial-dial--md",
      },
      sm: {
        base: "radial-dial--sm",
      },
    },
  },
});

export type RadialDialVariants = VariantProps<typeof radialDialVariants>;
