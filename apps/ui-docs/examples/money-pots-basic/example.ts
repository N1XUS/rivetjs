import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MoneyPots",
  summary: "Pull a drop out of one pot into the other, or press the two one after the other.",
  tags: ["money-pots"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-pot='daily']" },
    { expect: ["[data-slot='money-pots-status']", "$50 from Everyday. Where to?"] },
    { click: "[data-pot='trip']" },
    { expect: ["[data-pot='trip'] [data-pot-amount]", "$330"] },
  ],
});
