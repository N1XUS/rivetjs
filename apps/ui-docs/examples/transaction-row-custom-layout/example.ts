import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TransactionRow: Custom layout",
  summary: "A mark of your own on the picture, a chip beside the name, and a button in the receipt that closes it.",
  tags: ["transaction-row", "button", "chip"],
  status: "experimental",
  frame: { height: 360 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-transaction-head]" },
    { attr: ["[data-transaction-head]", "aria-expanded", "true"] },
    { click: "#done" },
    { attr: ["[data-transaction-head]", "aria-expanded", "false"] },
  ],
});
