import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CandleChart: Custom layout",
  summary: "Change since the morning beside the price, the candle that is read as a grid, buttons that zoom.",
  tags: ["candle-chart", "button", "card"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [{ press: ["[data-slot='candle-chart'] input", "ArrowLeft"] }, { expect: ["#read", "high"] }, { click: "[aria-label='Closer']" }],
});
