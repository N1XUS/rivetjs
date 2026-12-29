import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RulerSlider: Usage",
  summary: "A weight in half kilos. Flick the ruler, it stops on a mark.",
  tags: ["ruler-slider"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#weight [data-slot=ruler-slider-scale]", 180, 0] },
    { attr: ["#weight", "data-active", null] },
    { absent: "#weight [data-text-stage]" },
    { press: ["#weight input", "Home"] },
    { expect: ["#weight-saved", "Saved: 40.0 kg"] },
    { press: ["#weight input", "ArrowRight"] },
    { expect: ["#weight-saved", "Saved: 40.5 kg"] },
    { attr: ["#weight input", "aria-valuetext", "40.5 kg"] },
    { expect: ["#weight [data-slot=ruler-slider-number]", "40.5"] },
  ],
});
