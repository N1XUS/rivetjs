import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CandleChart: Clock and language",
  summary: "Berlin time and German words above, a clock with twelve hours below.",
  tags: ["candle-chart"],
  status: "experimental",
  frame: { height: 720 },
  show: ["src/routes/index.tsx"],
  test: [
    { press: ["#berlin input", "ArrowLeft"] },
    { expect: ["#berlin [data-slot='candle-chart-note']", "14:5"] },
    { press: ["#boston input", "ArrowLeft"] },
    { expect: ["#boston [data-slot='candle-chart-note']", "AM"] },
  ],
});
