import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Kpi: Another Period",
  summary: "Digits roll first, the chip follows. While new figures load, the old ones stay and turn pale.",
  tags: ["kpi", "trend-chip"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#revenue [data-slot=kpi-value]", "$12,480"] },
    { click: "#period button:nth-of-type(2)" },
    { expect: ["#revenue [data-slot=kpi-value]", "$48,210"] },
    { attr: ["#revenue [data-slot=kpi-trend]", "data-trend", "down"] },
  ],
});
