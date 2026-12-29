import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PriceRange: One dot, one product",
  summary: "A small shop drawn as dots. The coloured ones are the number on the button.",
  tags: ["price-range", "card"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "[data-price-range][data-pieces]" }, { click: "[data-price-clear]" }, { expect: ["[data-slot=price-range-action]", "Show 34 products"] }],
});
