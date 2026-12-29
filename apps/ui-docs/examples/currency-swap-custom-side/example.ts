import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CurrencySwap: Custom side",
  summary: "The balance and a button for all of it, always on the side that pays.",
  tags: ["currency-swap", "button"],
  status: "experimental",
  frame: { height: 370 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[aria-label='Use all']" },
    { expect: ["[data-slot='currency-swap-side']:first-child [data-slot='currency-swap-amount']", "1,200.00"] },
    { click: "[data-slot='currency-swap-turn']" },
    { expect: ["[data-slot='currency-swap-side']:first-child", "Balance $84.10"] },
  ],
});
