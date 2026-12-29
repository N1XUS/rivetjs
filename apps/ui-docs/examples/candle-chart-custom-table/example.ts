import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CandleChart: Custom table",
  summary: "A column more: the volume. Ten rows.",
  tags: ["candle-chart", "card"],
  status: "experimental",
  frame: { height: 470 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["thead", "Volume"] }],
});
