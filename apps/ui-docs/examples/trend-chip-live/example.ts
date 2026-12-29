import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TrendChip: A Change That Turns Around",
  summary: "The arrow swings over, the colour follows, the digits roll.",
  tags: ["trend-chip"],
  status: "experimental",
  frame: { height: 200 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#speed", "data-trend", "up"] },
    { click: "#turn" },
    { attr: ["#speed", "data-trend", "down"] },
    { expect: ["#speed", "3.1%"] },
    { expect: ["#sales [data-slot=trend-chip-value]", "$860"] },
  ],
});
