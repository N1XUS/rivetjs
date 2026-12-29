import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TransactionRow: Custom amount",
  summary: "Paid abroad: a second line below the amount. Both move into the receipt as one piece.",
  tags: ["transaction-row"],
  status: "experimental",
  frame: { height: 360 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-transaction-head]" },
    { attr: ["[data-transaction-head]", "aria-expanded", "true"] },
    { expect: ["[data-transaction-amount]", "£97.20"] },
  ],
});
