import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RulerSlider: Splitting a bill",
  summary: "The tip on a small ruler, the people on a stepper, the sum follows both.",
  tags: ["ruler-slider", "card", "number-stepper", "animated-number"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#split [data-slot=ruler-slider-scale]", 150, 0] },
    { attr: ["#split .ruler-slider", "data-active", null] },
    { press: ["#split .ruler-slider input", "Home"] },
    { expect: ["#each", "$42.00"] },
    { press: ["#split .ruler-slider input", "End"] },
    { expect: ["#each", "$54.60"] },
  ],
});
