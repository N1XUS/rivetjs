import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CashflowLine: Custom bubble",
  summary: "The bubble also says what is due on the day. Point at December 15.",
  tags: ["cashflow-line"],
  status: "experimental",
  frame: { height: 440 },
  show: ["src/routes/index.tsx"],
});
