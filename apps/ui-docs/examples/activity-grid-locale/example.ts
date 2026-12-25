import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ActivityGrid: Weekdays, colour and language",
  summary: "Three months of training in German: weekday names, weeks from Monday, an own colour.",
  tags: ["activity-grid"],
  status: "experimental",
  frame: { height: 280 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[role=rowheader]", "Mo"] }, { hover: "[data-date='2026-12-22']" }, { expect: ["[data-slot=activity-grid-tooltip]", "am 22.12.2026"] }],
});
