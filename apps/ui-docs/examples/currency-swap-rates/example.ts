import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "CurrencySwap: A rate that is held",
  summary: "Type in either line, choose what you get, turn it around. The rate is held for twenty seconds, then the app gets a new one.",
  tags: ["currency-swap", "card"],
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-slot='currency-swap-turn']" },
    { expect: ["[data-slot='currency-swap-side']:first-child [data-slot='currency-swap-amount']", "271.50"] },
    { expect: ["[data-slot='currency-swap-status']", "You pay $271.50, You get €250.00"] },
    { fill: ["[data-slot='currency-swap-side']:first-child input", "100"] },
    { expect: ["[data-slot='currency-swap-side']:last-child [data-slot='currency-swap-amount']", "92.08"] },
    { click: "[data-currency-pick='UAH']" },
    { expect: ["[data-slot='currency-swap-side']:last-child [data-slot='currency-swap-amount']", "4,160.22"] },
    { expect: ["[data-slot='currency-swap-rate']", "1 USD = 41.6022 UAH"] },
    { attr: ["[data-currency-pick='UAH']", "aria-pressed", "true"] },
  ],
});
