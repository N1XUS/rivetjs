import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CashflowLine: Disabled",
  summary: "The bills stay on their days.",
  tags: ["cashflow-line"],
  status: "experimental",
  frame: { height: 440 },
  show: ["src/routes/index.tsx"],
  test: [{ attr: ["[data-slot='cashflow-line']", "data-disabled", "true"] }, { absent: "[data-cashflow-item][tabindex]" }],
});
