import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CandleChart: Tailwind CSS",
  summary: "Other colours for up and down, by variables. The canvas follows them.",
  tags: ["candle-chart"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "[data-slot='candle-chart'][data-drawn]" }],
});
