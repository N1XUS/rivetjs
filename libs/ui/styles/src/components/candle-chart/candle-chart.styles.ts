import "../../../out/candle-chart.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const candleChartVariants = tv({
  slots: {
    back: "candle-chart__back",
    base: "candle-chart",
    body: "candle-chart__body",
    canvas: "candle-chart__canvas",
    color: "candle-chart__color",
    down: "candle-chart__down",
    frame: "candle-chart__frame",
    head: "candle-chart__head",
    hour: "candle-chart__hour",
    input: "candle-chart__input",
    line: "candle-chart__line",
    mark: "candle-chart__mark",
    note: "candle-chart__note",
    now: "candle-chart__now",
    picture: "candle-chart__picture",
    plot: "candle-chart__plot",
    price: "candle-chart__price",
    row: "candle-chart__row",
    scroll: "candle-chart__scroll",
    still: "candle-chart__still",
    table: "candle-chart__table",
    tag: "candle-chart__tag",
    up: "candle-chart__up",
    value: "candle-chart__value",
  },
});

export type CandleChartVariants = VariantProps<typeof candleChartVariants>;
