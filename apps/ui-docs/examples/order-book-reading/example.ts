import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "OrderBook: Read it outside",
  summary: "The app hears about every level the finger or the mouse is over.",
  tags: ["order-book", "card"],
  status: "experimental",
  frame: { height: 540 },
  show: ["src/routes/index.tsx"],
  test: [{ press: ["[data-slot='order-book'] input", "ArrowRight"] }, { expect: ["#reading", "€101.24 each"] }],
});
