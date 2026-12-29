import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "OrderBook: Small amounts",
  summary: "Prices in whole tens, amounts with five digits, four levels on each side. It is paused until somebody presses play.",
  tags: ["order-book"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[data-book-level='ask 91240']", "0.00042"] }, { attr: ["[data-slot='order-book-pause']", "aria-pressed", "true"] }],
});
