import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "CurrencySwap: Your own picker",
  summary: "Without currencies there are no buttons below. Saved pairs write to the same signal, and the swap shows the way there.",
  tags: ["currency-swap", "button"],
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#pair-1" },
    { expect: ["[data-slot='currency-swap-side']:first-child [data-currency-code]", "GBP"] },
    { expect: ["[data-slot='currency-swap-side']:last-child [data-currency-code]", "JPY"] },
    { expect: ["[data-slot='currency-swap-side']:last-child [data-slot='currency-swap-amount']", "29,137"] },
    { click: "[data-slot='currency-swap-turn']" },
    { expect: ["#now", "JPY to GBP"] },
  ],
});
