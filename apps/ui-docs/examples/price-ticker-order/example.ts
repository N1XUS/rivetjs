import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "PriceTicker: Prices on request",
  summary: "Nothing has to be live: new prices when somebody asks for them, and the rows change places.",
  tags: ["price-ticker", "button", "card"],
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-price-row='kilo']", "212.85"] },
    { click: "#update" },
    { expect: ["[data-price-row='kilo']", "219.40"] },
    { expect: ["[data-slot='price-ticker-list'] > li:first-child", "Kilo Grid"] },
  ],
});
