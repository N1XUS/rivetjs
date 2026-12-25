import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "CandleChart: A year of days",
  summary: "Daily candles with their own words, no live price. The keys go from day to day, plus and minus zoom.",
  tags: ["candle-chart", "card"],
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { press: ["[data-slot='candle-chart'] input", "End"] },
    { press: ["[data-slot='candle-chart'] input", "ArrowLeft"] },
    { expect: ["[data-slot='candle-chart-note']", "Dec 23"] },
  ],
});
