import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Calendar: Months and Years",
  summary: "A title that leads from the days to the months and the years.",
  tags: ["calendar"],
  status: "experimental",
  frame: { height: 296, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot=calendar-view-title]", "October 2026"] },
    { click: "[data-slot=calendar-view-trigger]" },
    { matches: "[data-calendar-layer=months][data-open]" },
    { click: "[data-slot=calendar-month-cell]:first-child" },
    { matches: "[data-date='2026-01-14']" },
  ],
});
