import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PriceRange: Shoes by price",
  summary: "Drag a handle, the part between them, or type a price.",
  tags: ["price-range"],
  status: "experimental",
  frame: { height: 290 },
  show: ["src/routes/index.tsx"],
  test: [
    { fill: ["[data-price-field='to']", "60"] },
    { press: ["[data-price-field='to']", "Enter"] },
    { attr: ["[data-price-handle='to'] input", "aria-valuetext", "€60"] },
  ],
});
