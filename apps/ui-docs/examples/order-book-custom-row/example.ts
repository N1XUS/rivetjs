import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "OrderBook: Custom row",
  summary: "A third column with everything up to a level, and a mark on the level with an order of your own.",
  tags: ["order-book"],
  status: "experimental",
  frame: { height: 470 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[data-book-level='ask 101.28']", "295"] }, { click: "[aria-label='Your order: 40']" }, { expect: ["#mine", "Order of 40 at 101.2"] }],
});
