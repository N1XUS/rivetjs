import "../../../out/order-book.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const orderBookVariants = tv({
  slots: {
    amount: "order-book__amount",
    bar: "order-book__bar",
    base: "order-book",
    body: "order-book__body",
    head: "order-book__head",
    input: "order-book__input",
    label: "order-book__label",
    ladder: "order-book__ladder",
    middle: "order-book__middle",
    middleContent: "order-book__middle-content",
    now: "order-book__now",
    number: "order-book__number",
    pause: "order-book__pause",
    price: "order-book__price",
    row: "order-book__row",
    titles: "order-book__titles",
    words: "order-book__words",
  },
});

export type OrderBookVariants = VariantProps<typeof orderBookVariants>;
