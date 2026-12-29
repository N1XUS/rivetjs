import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ActivityGrid: Custom Styles",
  summary: "Round days in another colour, without a tooltip.",
  tags: ["activity-grid"],
  status: "experimental",
  frame: { height: 280 },
  show: ["src/routes/index.tsx"],
  test: [{ hover: "[data-date='2026-06-09']" }, { absent: "[data-slot='activity-grid-tooltip']" }],
});
