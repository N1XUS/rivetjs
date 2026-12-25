import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "PriceTicker: Rows that open",
  summary: "With onAction every row is a button: here it chooses what the chart above shows.",
  tags: ["price-ticker", "candle-chart", "card"],
  frame: { height: 760 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-price-row='kilo'] button" },
    { expect: ["[data-slot='candle-chart-note']", "Kilo Grid"] },
    { expect: ["[data-slot='candle-chart-price']", "€212.85"] },
  ],
});
