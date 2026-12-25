import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ScrubChart: Usage",
  summary: "Drag along the line to read an hour. Two fingers, a mouse drag or Shift with the arrow keys compare two.",
  tags: ["scrub-chart", "card"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#temperature [data-slot=scrub-chart-plot]", -40, 0] },
    { attr: ["#temperature", "data-reading", null] },
    { hover: "#temperature [data-slot=scrub-chart-plot]" },
    { attr: ["#temperature", "data-reading", "point"] },
    { press: ["#temperature input", "Home"] },
    { expect: ["#temperature [data-slot=scrub-chart-label]", "00:00"] },
    { expect: ["#temperature [data-slot=scrub-chart-value]", "9 °C"] },
    { press: ["#temperature input", "Shift+End"] },
    { attr: ["#temperature", "data-reading", "range"] },
    { expect: ["#temperature [data-slot=scrub-chart-change]", "+1 °C"] },
    { key: "Escape" },
    { attr: ["#temperature", "data-reading", null] },
  ],
});
