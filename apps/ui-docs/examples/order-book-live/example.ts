import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "OrderBook: An order that eats",
  summary: "Press Buy 300 and watch it take one level after another. Slide over the levels to see what an order that deep would cost.",
  tags: ["order-book", "button", "card"],
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-book-words]", "Gap 0.02"] },
    { press: ["[data-slot='order-book'] input", "ArrowRight"] },
    { expect: ["[data-book-words]", "Buy 162 for"] },
    { press: ["[data-slot='order-book'] input", "Escape"] },
    { click: "#buy" },
    { absent: "[data-book-level='ask 101.24']:not([aria-hidden])" },
    { expect: ["[data-book-words]", "Gap"] },
  ],
});
