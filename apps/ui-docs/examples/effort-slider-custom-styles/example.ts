import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "EffortSlider: Colours",
  summary: "Another light for the last level and a thicker line.",
  tags: ["effort-slider"],
  status: "experimental",
  frame: { height: 280 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: ".effort-slider[data-tone=ultra]" }],
});
