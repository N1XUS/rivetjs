import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PriceRange: A filter over a shop",
  summary: "The button counts while the handles move, the products follow when the finger lifts. An empty range offers the nearest product.",
  tags: ["price-range", "button", "card"],
  status: "experimental",
  frame: { height: 760 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot='price-range-action']", "Show 40 products"] },
    { fill: ["[data-price-field='to']", "20"] },
    { press: ["[data-price-field='to']", "Enter"] },
    { expect: ["[data-slot='price-range-action']", "Show 11 products"] },
    { expect: ["#found", "11 products"] },
    { fill: ["[data-price-field='from']", "101"] },
    { press: ["[data-price-field='from']", "Enter"] },
    { fill: ["[data-price-field='to']", "110"] },
    { press: ["[data-price-field='to']", "Enter"] },
    { expect: ["[data-slot='price-range-action']", "Nothing here"] },
    { click: "[data-slot='price-range-action']" },
    { expect: ["[data-slot='price-range-action']", "Show 1 product"] },
  ],
});
