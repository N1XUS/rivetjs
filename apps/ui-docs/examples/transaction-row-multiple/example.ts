import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TransactionRow: Several open",
  summary: "isMultiple on the list lets receipts stay open beside each other. The first one is open from the start.",
  tags: ["transaction-row"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-slot='transaction-row']:nth-child(2) [data-transaction-head]" },
    { attr: ["[data-slot='transaction-row']:nth-child(2) [data-transaction-head]", "aria-expanded", "true"] },
    { attr: ["[data-slot='transaction-row']:nth-child(1) [data-transaction-head]", "aria-expanded", "true"] },
  ],
});
