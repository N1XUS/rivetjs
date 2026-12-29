import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TransactionRow: Languages",
  summary: "Another language and its numbers, an amount in another shape, and every word that is read out.",
  tags: ["transaction-row"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot='transaction-row']:nth-child(1)", "Wird bezahlt"] },
    { expect: ["[data-slot='transaction-row']:nth-child(2) [data-transaction-amount]", "1.250,00"] },
    { expect: ["[data-slot='transaction-row']:nth-child(3) [data-transaction-amount]", "450 Punkte"] },
  ],
});
