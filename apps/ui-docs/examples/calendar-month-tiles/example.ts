import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Calendar: Your Own Months",
  summary: "Months with something of your own in them.",
  tags: ["calendar"],
  status: "experimental",
  frame: { height: 296, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "[data-calendar-layer=months][data-open]" },
    { click: "[data-slot=calendar-month-cell]:first-child" },
    { matches: "[data-date='2026-01-14']" },
  ],
});
