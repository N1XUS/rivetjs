import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RulerSlider: Custom Styles",
  summary: "Thin marks, a red needle and a light number.",
  tags: ["ruler-slider"],
  status: "experimental",
  frame: { height: 280 },
  show: ["src/routes/index.tsx"],
  test: [{ press: ["#dial input[type=range]", "ArrowRight"] }, { expect: ["#dial [data-ruler-number]", "98.9"] }],
});
