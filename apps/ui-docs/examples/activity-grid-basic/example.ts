import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ActivityGrid: Usage",
  summary: "A year of commits. Hover a day, or walk the days with the arrow keys.",
  tags: ["activity-grid"],
  status: "experimental",
  frame: { height: 280, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "[data-date='2026-12-23'][tabindex='0']" },
    { hover: "[data-date='2026-12-22']" },
    { expect: ["[data-slot=activity-grid-tooltip]", "on Dec 22, 2026"] },
    { press: ["[data-date='2026-12-23']", "ArrowLeft"] },
    { focused: "[data-date='2026-12-16']" },
    { expect: ["[data-slot=activity-grid-tooltip]", "on Dec 16, 2026"] },
    { key: "Home" },
    { focused: "[data-date='2025-12-24']" },
  ],
});
