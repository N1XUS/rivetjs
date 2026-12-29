import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PriceTicker: Custom row",
  summary: "A logo and a star in every row. The star keeps its own press, also after rows overtake.",
  tags: ["price-ticker", "toggle-button"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-price-row='moss'] [aria-pressed]" },
    { attr: ["[data-price-row='moss'] [aria-pressed]", "aria-pressed", "true"] },
    { click: "#next" },
    { expect: ["[data-price-row='moss'] [data-price-value]", "€17.20"] },
    { expect: ["[data-price-row]:first-child", "Alder Moss"] },
    { attr: ["[data-price-row='moss'] [aria-pressed]", "aria-pressed", "true"] },
  ],
});
