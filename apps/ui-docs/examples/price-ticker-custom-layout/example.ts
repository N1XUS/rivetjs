import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PriceTicker: Custom layout",
  summary: "The list first, below it a button with words and a line of your own from the hook.",
  tags: ["price-ticker"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-slot='price-ticker-pause']" },
    { expect: ["[data-slot='price-ticker-pause']", "Go on"] },
    { expect: ["#best", "Best today: Fern & Co"] },
  ],
});
