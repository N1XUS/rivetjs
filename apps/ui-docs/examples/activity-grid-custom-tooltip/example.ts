import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ActivityGrid: Custom Tooltip",
  summary: "Your own content in the tooltip. It follows from day to day.",
  tags: ["activity-grid"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [
    { hover: "[data-date='2026-06-09']" },
    { expect: ["[data-slot='activity-grid-tooltip']", "km"] },
    { hover: "[data-date='2026-05-31']" },
    { expect: ["[data-slot='activity-grid-tooltip']", "Rest"] },
  ],
});
