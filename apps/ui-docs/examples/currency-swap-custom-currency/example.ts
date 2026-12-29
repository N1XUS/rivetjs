import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CurrencySwap: Custom currency",
  summary: "A list on each side, and an icon on the coin. Choose the currency of the other side, and the two turn around.",
  tags: ["currency-swap", "select"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-currency-side='USD'] [data-slot='select-trigger']" },
    { click: "[data-slot='list-box-item']:nth-of-type(4)" },
    { expect: ["[data-slot='currency-swap-side']:last-child [data-slot='currency-swap-amount']", "40,850"] },
  ],
});
