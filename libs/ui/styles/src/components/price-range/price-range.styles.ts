import "../../../out/price-range.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const priceRangeVariants = tv({
  slots: {
    base: "price-range",
    action: "price-range__action",
    clear: "price-range__clear",
    dash: "price-range__dash",
    dots: "price-range__dots",
    field: "price-range__field",
    fields: "price-range__fields",
    fill: "price-range__fill",
    graph: "price-range__graph",
    handle: "price-range__handle",
    input: "price-range__input",
    layer: "price-range__layer",
    pair: "price-range__pair",
    plot: "price-range__plot",
    rail: "price-range__rail",
    slider: "price-range__slider",
    status: "price-range__status",
    symbol: "price-range__symbol",
    tip: "price-range__tip",
  },
});

export type PriceRangeVariants = VariantProps<typeof priceRangeVariants>;
