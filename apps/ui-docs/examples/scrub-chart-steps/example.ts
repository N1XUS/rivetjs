import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ScrubChart: Steps",
  summary: "Seven points: the mark glides from day to day, number and goal go along.",
  tags: ["scrub-chart", "card", "animated-number", "progress-bar"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#steps [data-slot=scrub-chart-plot]", -60, 0] },
    { expect: ["#steps-title", "Sunday"] },
    { press: ["#steps input[type=range]", "ArrowLeft"] },
    { expect: ["#steps-title", "Saturday"] },
    { expect: ["#steps-value", "13,450"] },
  ],
});
