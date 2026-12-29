import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Calendar: Motion",
  summary: "Months that follow a finger, and switches that turn it off.",
  tags: ["calendar"],
  status: "experimental",
  frame: { height: 360, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot=calendar-heading]", "October 2026"] },
    { click: "[data-slot=calendar-nav-button][slot=next]" },
    { matches: "[data-date='2026-11-30']" },
  ],
});
