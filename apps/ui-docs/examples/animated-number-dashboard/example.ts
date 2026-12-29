import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AnimatedNumber: Dashboard",
  summary: "One period switch drives three metrics, a ranked list and a year of activity.",
  tags: ["animated-number", "bar-list", "activity-grid", "kpi-group", "widget", "segment"],
  status: "experimental",
  frame: { height: 820, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#visitors", "8,421"] },
    { expect: ["#pages li:first-child", "Pricing"] },
    { click: "[role=radio]:nth-of-type(2)" },
    { expect: ["#visitors", "36,904"] },
    { expect: ["#pages li:first-child", "Docs"] },
    { expect: ["#pages li:first-child", "11,240"] },
    { click: "[role=radio]:nth-of-type(3)" },
    { expect: ["#pages li:first-child", "Changelog"] },
  ],
});
