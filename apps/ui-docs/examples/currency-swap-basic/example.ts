import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CurrencySwap: Two currencies",
  summary: "Type in either line, or press the arrows.",
  tags: ["currency-swap"],
  status: "experimental",
  frame: { height: 290 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-slot='currency-swap-turn']" },
    { expect: ["[data-slot='currency-swap-side']:first-child [data-slot='currency-swap-amount']", "271.50"] },
  ],
});
