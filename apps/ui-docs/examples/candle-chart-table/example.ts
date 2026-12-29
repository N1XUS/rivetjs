import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "CandleChart: The same prices as a table",
  summary: "kind switches between candles, a line and a table. onRead tells what is under the finger.",
  tags: ["candle-chart", "segment", "card"],
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-slot='segment-item']:nth-of-type(3)" },
    { expect: ["[data-slot='candle-chart-table'] tbody tr:first-child", "13:59"] },
    { click: "[data-slot='segment-item']:nth-of-type(1)" },
    { focused: "[data-slot='segment-item']:nth-of-type(1)" },
    { key: "Tab" },
    { key: "ArrowLeft" },
    { expect: ["#swing", "from low to high"] },
  ],
});
