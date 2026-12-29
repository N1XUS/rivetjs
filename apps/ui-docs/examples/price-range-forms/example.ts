import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PriceRange: Hills, bars, dots",
  summary: "The same products in three forms that turn into each other. As dots, each product is one, and the coloured ones are the number on the button.",
  tags: ["price-range", "segment", "card"],
  status: "experimental",
  frame: { height: 440 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[role=radio]:nth-of-type(3)" },
    { matches: "[data-price-range][data-pieces]" },
    { click: "[role=radio]:nth-of-type(1)" },
    { absent: "[data-price-range][data-pieces]" },
  ],
});
