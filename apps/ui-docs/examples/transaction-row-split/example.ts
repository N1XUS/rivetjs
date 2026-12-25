import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "TransactionRow: Split the bill in its receipt",
  summary: "The receipt holds anything. Here it is a SplitBill, and the money the others owe comes in as rows of its own.",
  tags: ["transaction-row", "split-bill", "button"],
  frame: { height: 680 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-split-person='noor']" },
    { expect: ["[data-split-person='mia'] [data-slot='split-bill-amount']", "€43.20"] },
    { click: "#ask" },
    { expect: ["[data-slot='transaction-row']:nth-child(2)", "Ombra"] },
    { expect: ["[data-slot='transaction-row']:first-child", "+€43.20"] },
  ],
});
