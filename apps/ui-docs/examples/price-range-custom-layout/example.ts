import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PriceRange: Custom layout",
  summary: "Labels over the fields, the graph first, the number of shoes in the heading and an icon in the button. The scale begins at €20.",
  tags: ["price-range", "card"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#title", "24 pairs"] },
    { fill: ["[data-price-field='to']", "40"] },
    { press: ["[data-price-field='to']", "Enter"] },
    { expect: ["#title", "3 pairs"] },
    { click: "#reset" },
    { expect: ["#title", "24 pairs, any price"] },
  ],
});
