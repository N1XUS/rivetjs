import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RulerSlider: Goal and Range",
  summary: "A band where the water is right for green tea, and a mark for the last time.",
  tags: ["ruler-slider"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "[data-slot='ruler-slider-mark'][data-range]" },
    { press: ["#tea input[type=range]", "Home"] },
    { attr: ["#tea input[type=range]", "aria-valuetext", "60 degrees, too cold"] },
  ],
});
