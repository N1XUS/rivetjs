import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CurrencySwap: Another language",
  summary: "Numbers and names of currencies follow the language, the other words are yours. At most six digits can be typed.",
  tags: ["currency-swap"],
  status: "experimental",
  frame: { height: 350 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot='currency-swap-side']:first-child [data-slot='currency-swap-amount']", "1.234,50"] },
    { fill: ["[data-slot='currency-swap-side']:first-child input", "12345678"] },
    { expect: ["[data-slot='currency-swap-side']:last-child [data-slot='currency-swap-amount']", "103.851,19"] },
  ],
});
