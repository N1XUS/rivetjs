import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TransactionRow: States",
  summary: "On its way, refused, over, and money that comes in. A row without a receipt is plain text.",
  tags: ["transaction-row"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot='transaction-row']:nth-child(1)", "Paying"] },
    { expect: ["[data-slot='transaction-row']:nth-child(2)", "Declined"] },
    { absent: "[data-transaction-head]" },
  ],
});
