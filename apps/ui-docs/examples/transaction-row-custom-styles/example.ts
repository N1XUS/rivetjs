import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TransactionRow: Tailwind CSS",
  summary: "A round picture, a mono amount that grows less, and a tinted receipt.",
  tags: ["transaction-row"],
  status: "experimental",
  frame: { height: 320 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "[data-transaction-head]" }, { attr: ["[data-transaction-head]", "aria-expanded", "true"] }],
});
