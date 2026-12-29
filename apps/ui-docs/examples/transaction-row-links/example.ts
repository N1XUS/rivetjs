import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TransactionRow: Links",
  summary: "With href a row leads to a page of its own instead of opening.",
  tags: ["transaction-row"],
  status: "experimental",
  frame: { height: 240 },
  show: ["src/routes/index.tsx"],
  test: [{ attr: ["[data-slot='transaction-row']:nth-child(1) a", "href", "#payment-1"] }, { absent: "[aria-expanded]" }],
});
