import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ScrubChart: Edge to edge",
  summary: "The line runs from one side of the card to the other, the area down to its lower edge.",
  tags: ["scrub-chart", "card"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [{ press: ["#balance input", "Home"] }, { expect: ["#balance [data-slot=scrub-chart-value]", "€3,120"] }],
});
