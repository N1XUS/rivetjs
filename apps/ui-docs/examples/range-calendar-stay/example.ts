import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RangeCalendar: Arrival and departure",
  summary: "Each day drawn by the app: its price, and what the two ends mean.",
  tags: ["range-calendar"],
  status: "experimental",
  frame: { height: 400, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[data-selection-start=true]", "In"] }, { expect: ["[data-selection-end=true]", "Out"] }],
});
