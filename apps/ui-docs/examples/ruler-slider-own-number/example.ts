import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RulerSlider: Number Elsewhere",
  summary: "The ruler without its number. The page shows the value in a sentence of its own.",
  tags: ["ruler-slider"],
  status: "experimental",
  frame: { height: 240 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#walk", "4.0 km"] },
    { press: ["#walk input[type=range]", "ArrowRight"] },
    { expect: ["#walk", "4.5 km"] },
    { absent: "[data-slot='ruler-slider-value']" },
  ],
});
