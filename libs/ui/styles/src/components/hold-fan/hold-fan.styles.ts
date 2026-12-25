import "../../../out/hold-fan.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const holdFanVariants = tv({
  slots: {
    backdrop: "hold-fan__backdrop",
    dot: "hold-fan__dot",
    item: "hold-fan__item",
    itemLabel: "hold-fan__item-label",
    layer: "hold-fan__layer",
    menu: "hold-fan",
    trigger: "hold-fan__trigger",
    word: "hold-fan__word",
  },
});

export type HoldFanVariants = VariantProps<typeof holdFanVariants>;
