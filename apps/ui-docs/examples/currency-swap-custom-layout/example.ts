import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CurrencySwap: Custom layout",
  summary: "The currencies on top, a sentence with the fee, and a button that waits while the rate runs out after five seconds.",
  tags: ["currency-swap", "button"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "[data-currency-pick='GBP']" }, { expect: ["#deal", "You get 0.8412 GBP for each EUR"] }, { expect: ["#go", "Get £210.30"] }],
});
