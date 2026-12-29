import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Calendar: Week That Opens",
  summary: "The week of the chosen day, and its month when it is pulled down.",
  tags: ["calendar"],
  status: "experimental",
  frame: { height: 360, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot=calendar-expand-trigger]", ""] },
    { absent: "[data-date='2026-10-27']" },
    { click: "[data-slot=calendar-expand-trigger]" },
    { matches: "[data-date='2026-10-27']" },
  ],
});
