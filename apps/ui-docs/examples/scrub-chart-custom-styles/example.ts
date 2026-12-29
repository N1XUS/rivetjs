import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ScrubChart: Tailwind CSS",
  summary: "Another colour, a lower box, larger dots and a font of your own, by classes and variables.",
  tags: ["scrub-chart"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[data-slot=scrub-chart-value]", "$133"] }],
});
