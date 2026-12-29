import "../../../out/cashflow-line.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const cashflowLineVariants = tv({
  slots: {
    base: "cashflow-line",
    coin: "cashflow-line__coin",
    dot: "cashflow-line__dot",
    drawing: "cashflow-line__drawing",
    field: "cashflow-line__field",
    head: "cashflow-line__head",
    headline: "cashflow-line__headline",
    hole: "cashflow-line__hole",
    input: "cashflow-line__input",
    item: "cashflow-line__item",
    line: "cashflow-line__line",
    lowest: "cashflow-line__lowest",
    mark: "cashflow-line__mark",
    past: "cashflow-line__past",
    plot: "cashflow-line__plot",
    stem: "cashflow-line__stem",
    tick: "cashflow-line__tick",
    tip: "cashflow-line__tip",
    tipText: "cashflow-line__tip-text",
    tipTitle: "cashflow-line__tip-title",
    today: "cashflow-line__today",
    under: "cashflow-line__under",
    zero: "cashflow-line__zero",
    zeroLabel: "cashflow-line__zero-label",
  },
});

export type CashflowLineVariants = VariantProps<typeof cashflowLineVariants>;
