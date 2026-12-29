import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TransactionRow: Receipt on request",
  summary: "The receipt is loaded when somebody opens the row for the first time.",
  tags: ["transaction-row", "skeleton"],
  status: "experimental",
  frame: { height: 320 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-transaction-head]" },
    { attr: ["[data-transaction-head]", "aria-expanded", "true"] },
    { expect: ["[data-transaction-more]", "Desk lamp"] },
  ],
});
