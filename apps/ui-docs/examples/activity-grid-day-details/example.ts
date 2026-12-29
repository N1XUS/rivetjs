import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ActivityGrid: Day Details",
  summary: "Press a day, or walk there with the arrow keys and press Enter.",
  tags: ["activity-grid"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-date='2026-06-10']" },
    { attr: ["[data-date='2026-06-10']", "aria-selected", "true"] },
    { expect: ["#run", "10 June"] },
    { press: ["[data-date='2026-06-10']", "ArrowDown"] },
    { key: "Enter" },
    { expect: ["#run", "11 June"] },
  ],
});
