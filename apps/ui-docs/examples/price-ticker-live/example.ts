import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "PriceTicker: Live prices",
  summary: "Digits that changed turn and light up, the strongest row overtakes the others. The button stops all of it.",
  tags: ["price-ticker", "segment", "card"],
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-slot='price-ticker-pause']" },
    { attr: ["[data-slot='price-ticker-pause']", "aria-pressed", "true"] },
    { click: "[data-slot='segment-item']:last-of-type" },
    { click: "[data-slot='price-ticker-pause']" },
    { expect: ["[data-slot='price-ticker-row']:first-child", "Alder Moss"] },
  ],
});
