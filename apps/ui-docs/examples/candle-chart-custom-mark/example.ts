import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CandleChart: Custom marks",
  summary: "What you paid is a row, the alarm is a button on its price, news stands at its minute. Pan and zoom: they go with the chart.",
  tags: ["candle-chart", "card"],
  status: "experimental",
  frame: { height: 500 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["#alarm", "94.00"] }, { click: "#alarm" }, { expect: ["#alarm", "94.50"] }],
});
