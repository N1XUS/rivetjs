import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "TransactionRow: Paying now",
  summary: "A new payment pushes the list down with a line running around its picture. It closes to a check, or the row says why it did not work.",
  tags: ["transaction-row", "button"],
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#coffee" },
    { expect: ["[data-slot='transaction-row']:nth-child(3)", "Studio Lumen"] },
    { expect: ["[data-slot='transaction-row']:first-child [data-slot='transaction-row-name']", "Paying"] },
    { attr: ["[data-slot='transaction-row']:first-child", "data-status", "settled"] },
    { expect: ["[data-slot='transaction-row']:first-child [data-slot='transaction-row-status']", "Kiosk 21, -€3.20: Paid"] },
    { click: "#shoes" },
    { attr: ["[data-slot='transaction-row']:first-child", "data-status", "failed"] },
    { expect: ["[data-slot='transaction-row']:first-child [data-slot='transaction-row-name']", "Over the daily limit"] },
  ],
});
