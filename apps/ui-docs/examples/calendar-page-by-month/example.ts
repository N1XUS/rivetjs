import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Calendar: One month at a time",
  summary: "Two months, and the arrows move by one.",
  tags: ["calendar"],
  status: "experimental",
  frame: { height: 360, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot=calendar-heading]", "October 2026"] },
    { click: "[data-slot=calendar-nav-button][slot=next]" },
    { expect: ["[data-slot=calendar-heading]", "November 2026"] },
  ],
});
