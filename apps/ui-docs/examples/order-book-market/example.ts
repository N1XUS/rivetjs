import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "OrderBook: Beside its chart",
  summary: "Both sides move ten times a second and the chart follows the middle price. One switch stops it.",
  tags: ["order-book", "candle-chart", "card"],
  frame: { height: 900 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-slot='order-book-pause']" },
    { attr: ["[data-slot='order-book-pause']", "aria-pressed", "true"] },
    { expect: ["[data-slot='candle-chart-note']", "Fern & Co, stopped"] },
  ],
});
