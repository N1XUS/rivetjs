import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ScrubChart: Custom layout",
  summary: "The readout below the line, with a third number that a component of the app works out.",
  tags: ["scrub-chart", "card"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#spread", "from 48 to 71"] },
    { press: ["#pulse input", "Home"] },
    { press: ["#pulse input", "Shift+PageUp"] },
    { attr: ["#pulse", "data-reading", "range"] },
    { matches: "[data-slot=scrub-chart-plot]:first-child" },
  ],
});
