import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PriceRange: In Ukrainian, with hryvnia",
  summary: "The sign stands after the number, and the words on the button follow the plural rules of the language.",
  tags: ["price-range", "card", "i18n"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot='price-range-action']", "Показати 21 товар"] },
    { fill: ["[data-price-field='to']", "600"] },
    { press: ["[data-price-field='to']", "Enter"] },
    { expect: ["[data-slot='price-range-action']", "Показати 3 товари"] },
    { click: "[data-slot='price-range-clear']" },
    { expect: ["[data-slot='price-range-action']", "Показати 21 товар"] },
  ],
});
