import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "EffortSlider: Custom layout",
  summary: "Only the parts you need, with a level shown your way.",
  tags: ["effort-slider"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [{ press: ["input[type=range]", "End"] }, { expect: [".effort-slider__value", "Ultra"] }],
});
