import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "AmountInput: Other currencies",
  summary: "Decimals, signs and the side of the symbol follow the currency and the language. The yen has no cents, so the key goes.",
  tags: ["amount-input", "segment"],
  frame: { height: 620 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-amount-key='.']" },
    { click: "[data-amount-key='5']" },
    { expect: ["[data-slot='amount-input-number']", "1.250,5"] },
    { click: "[data-slot=segment-item]:nth-of-type(2)" },
    { expect: ["[data-slot='amount-input-number']", "18,000"] },
    { matches: "[data-amount-key='.']:disabled" },
  ],
});
