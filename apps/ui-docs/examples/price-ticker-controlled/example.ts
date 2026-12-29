import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PriceTicker: Controlled",
  summary: "A switch of the app holds the pause. Prices that come meanwhile are written when it goes on.",
  tags: ["price-ticker", "switch"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-slot='switch']" },
    { click: "#next" },
    { expect: ["[data-price-row='moss'] [data-price-value]", "€16.03"] },
    { click: "[data-slot='switch']" },
    { expect: ["[data-price-row='moss'] [data-price-value]", "€17.20"] },
  ],
});
