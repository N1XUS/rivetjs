import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ActivityGrid: Profile card",
  summary: "A profile with the last half year of work. On a narrow screen the grid starts at today.",
  tags: ["activity-grid", "avatar", "card"],
  status: "experimental",
  frame: { height: 380 },
  show: ["src/routes/index.tsx"],
  test: [{ hover: "[data-date='2026-12-21']" }, { expect: ["[data-slot=activity-grid-tooltip]", "Dec 21, 2026"] }],
});
