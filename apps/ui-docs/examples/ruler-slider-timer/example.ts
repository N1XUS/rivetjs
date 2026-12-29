import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RulerSlider: Timer",
  summary: "Minutes shown as hours, a long mark every quarter, and buttons that move the ruler.",
  tags: ["ruler-slider", "button"],
  status: "experimental",
  frame: { height: 320 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#presets button:has-text('Film')" },
    { expect: ["#timer [data-slot=ruler-slider-number]", "1:30"] },
    { attr: ["#timer", "data-active", null] },
    { attr: ["#timer input", "aria-valuetext", "90 minutes"] },
    { swipe: ["#timer [data-slot=ruler-slider-scale]", -120, 0] },
    { attr: ["#timer", "data-active", null] },
    { press: ["#timer input", "End"] },
    { expect: ["#timer [data-slot=ruler-slider-number]", "3:00"] },
  ],
});
