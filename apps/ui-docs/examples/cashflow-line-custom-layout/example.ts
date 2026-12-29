import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CashflowLine: Custom layout",
  summary: "The line first, then what is safe to spend a day. The number follows while a bill is dragged.",
  tags: ["cashflow-line"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["#safe", "€10.93"] }, { press: ["[data-cashflow-item='gifts']", "End"] }, { expect: ["#safe", "€25.60"] }],
});
