import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ScrubChart: Price",
  summary: "A price that rolls to the day under the finger, and a switch for the range.",
  tags: ["scrub-chart", "card", "animated-number", "segment", "trend-chip"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#price [data-slot=scrub-chart-plot]", 60, 0] },
    { expect: ["#price-label", "Dec 2 – Dec 31"] },
    { press: ["#price input", "Home"] },
    { attr: ["#price .scrub-chart", "data-reading", "point"] },
    { expect: ["#price-label", "Dec 2 – Dec 2"] },
    { click: "[role=radio]:has-text('Week')" },
    { expect: ["#price-label", "Dec 25 – Dec 31"] },
    { attr: ["#price input", "max", "6"] },
  ],
});
