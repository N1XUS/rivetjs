import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "EffortSlider: Usage",
  summary: "Six levels. Pull the thumb all the way for the last one.",
  tags: ["effort-slider"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: [".effort-slider__value", "Medium"] },
    { press: ["input[type=range]", "End"] },
    { expect: [".effort-slider__value", "Ultra"] },
    { matches: ".effort-slider[data-tone=ultra]" },
  ],
});
