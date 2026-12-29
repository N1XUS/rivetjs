import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ScrubChart: One scale",
  summary: "Two charts from 0 to 30 degrees, so that the lines can be compared by eye.",
  tags: ["scrub-chart", "card"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { press: ["#oslo input", "Home"] },
    { expect: ["#oslo [data-slot=scrub-chart-label]", "January"] },
    { expect: ["#lisbon [data-slot=scrub-chart-value]", "18°"] },
  ],
});
