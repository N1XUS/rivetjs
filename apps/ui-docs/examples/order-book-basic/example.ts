import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "OrderBook: Around a price",
  summary: "Slide over the levels to see what an order that deep costs. A press keeps it.",
  tags: ["order-book"],
  status: "experimental",
  frame: { height: 440 },
  show: ["src/routes/index.tsx"],
  test: [{ press: ["[data-slot='order-book'] input", "ArrowRight"] }, { expect: ["[data-book-words]", "Buy 160 for €16,198.40"] }],
});
