import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TransactionRow: Controlled",
  summary: "One signal holds whether the receipt is open: a button outside writes it, a press on the row too.",
  tags: ["transaction-row", "button"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#turn" },
    { attr: ["[data-transaction-head]", "aria-expanded", "true"] },
    { expect: ["#turn", "Close the receipt"] },
    { click: "[data-transaction-head]" },
    { expect: ["#turn", "Open the receipt"] },
  ],
});
