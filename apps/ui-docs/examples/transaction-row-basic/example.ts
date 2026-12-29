import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TransactionRow",
  summary: "Press the payment: its picture, name and amount become the head of its receipt.",
  tags: ["transaction-row"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-transaction-head]" },
    { attr: ["[data-transaction-head]", "aria-expanded", "true"] },
    { expect: ["[data-transaction-more]", "Bread, eggs"] },
  ],
});
