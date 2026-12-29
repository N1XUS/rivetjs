import "../../../out/price-ticker.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const priceTickerVariants = tv({
  slots: {
    base: "price-ticker",
    change: "price-ticker__change",
    description: "price-ticker__description",
    dot: "price-ticker__dot",
    drawing: "price-ticker__drawing",
    head: "price-ticker__head",
    label: "price-ticker__label",
    line: "price-ticker__line",
    list: "price-ticker__list",
    name: "price-ticker__name",
    numbers: "price-ticker__numbers",
    path: "price-ticker__path",
    pause: "price-ticker__pause",
    price: "price-ticker__price",
    row: "price-ticker__row",
    words: "price-ticker__words",
  },
});

export type PriceTickerVariants = VariantProps<typeof priceTickerVariants>;
