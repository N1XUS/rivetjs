import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CashflowLine: Custom bill",
  summary: "A mark on what is not confirmed. A press opens the bill below, a drag still moves it.",
  tags: ["cashflow-line", "button"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-cashflow-item='power']" },
    { expect: ["#bill", "Power"] },
    { click: "#confirm" },
    { absent: "[data-cashflow-item='power'] .bg-warning" },
  ],
});
