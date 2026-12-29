import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "TransactionRow: A list and its receipts",
  summary: "Press a payment: its picture, name and amount become the head of the receipt. Another press, or Escape, puts them back.",
  tags: ["transaction-row", "card", "button"],
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-slot='transaction-row']:nth-child(2) button" },
    { attr: ["[data-slot='transaction-row']:nth-child(2) button", "aria-expanded", "true"] },
    { expect: ["[data-slot='transaction-row']:nth-child(2) [data-slot='transaction-row-detail']", "Desk lamp"] },
    { click: "[data-slot='transaction-row']:nth-child(3) button" },
    { attr: ["[data-slot='transaction-row']:nth-child(2) button", "aria-expanded", "false"] },
    { press: ["[data-slot='transaction-row']:nth-child(3) button", "Escape"] },
    { attr: ["[data-slot='transaction-row']:nth-child(3) button", "aria-expanded", "false"] },
  ],
});
