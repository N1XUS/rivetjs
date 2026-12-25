import "../../../out/bar-list.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const barListVariants = tv({
  slots: {
    bar: "bar-list__bar",
    base: "bar-list",
    item: "bar-list__item",
    label: "bar-list__label",
    row: "bar-list__row",
    text: "bar-list__text",
    value: "bar-list__value",
  },
});

export type BarListVariants = VariantProps<typeof barListVariants>;
