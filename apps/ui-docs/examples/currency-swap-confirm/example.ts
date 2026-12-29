import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "CurrencySwap: Exchange and confirm",
  summary: "The slider below says what it is about to do. The rate runs out after eight seconds, and the first request for a new one fails.",
  tags: ["currency-swap", "slide-to-confirm", "card"],
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { fill: ["[data-slot='currency-swap-side']:last-child input", "1000"] },
    { expect: ["[data-slot='currency-swap-side']:first-child [data-slot='currency-swap-amount']", "920.81"] },
    { expect: ["[data-slot='slide-to-confirm']", "Slide to get $1,000"] },
  ],
});
