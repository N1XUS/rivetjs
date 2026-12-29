import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "CandleChart: Live prices",
  summary: "Change the interval and neighbours slide together into one candle, or come apart again. Throw it, pinch it, point at it.",
  tags: ["candle-chart", "segment", "card"],
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[aria-label='One candle is'] [data-slot='segment-item']:nth-of-type(2)" },
    { press: ["[data-slot='candle-chart'] input", "ArrowLeft"] },
    { expect: ["[data-slot='candle-chart-note']", "Open"] },
    { press: ["[data-slot='candle-chart'] input", "Escape"] },
    { expect: ["[data-slot='candle-chart-note']", "Coffee, a kilo in Trieste"] },
    { click: "[aria-label='Table']" },
    { expect: ["[data-slot='candle-chart-table'] thead", "Close"] },
    { click: "[aria-label='Line']" },
    { absent: "[data-slot='candle-chart-table']" },
  ],
});
