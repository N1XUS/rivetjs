import "../../../out/currency-swap.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const currencySwapVariants = tv({
  slots: {
    amount: "currency-swap__amount",
    base: "currency-swap",
    code: "currency-swap__code",
    coin: "currency-swap__coin",
    currency: "currency-swap__currency",
    field: "currency-swap__field",
    figure: "currency-swap__figure",
    hidden: "currency-swap__hidden",
    hold: "currency-swap__hold",
    label: "currency-swap__label",
    line: "currency-swap__line",
    number: "currency-swap__number",
    pick: "currency-swap__pick",
    picks: "currency-swap__picks",
    quote: "currency-swap__quote",
    rate: "currency-swap__rate",
    retry: "currency-swap__retry",
    ring: "currency-swap__ring",
    side: "currency-swap__side",
    sides: "currency-swap__sides",
    symbol: "currency-swap__symbol",
    time: "currency-swap__time",
    turn: "currency-swap__turn",
    unit: "currency-swap__unit",
    words: "currency-swap__words",
  },
});

export type CurrencySwapVariants = VariantProps<typeof currencySwapVariants>;
