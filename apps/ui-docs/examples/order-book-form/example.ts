import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "OrderBook: Marks the order of a form",
  summary: "The levels an order would take are marked while the amount is chosen, and a pressed level fills in the amount.",
  tags: ["order-book", "number-stepper", "card"],
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-book-words]", "Buy 200 for"] },
    { click: "[data-slot='number-stepper-increment-button']" },
    { expect: ["[data-book-words]", "Buy 210 for"] },
    { click: "[data-book-level='ask 101.28']" },
    { expect: ["[data-book-words]", "Buy 360 for"] },
    { click: "[data-slot='number-stepper-increment-button']" },
    { expect: ["[data-book-words]", "Buy 370 for"] },
  ],
});
