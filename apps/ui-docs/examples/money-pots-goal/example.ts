import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "MoneyPots: With a list of moves",
  summary: "Every drop becomes a row in the list below, and the goal that was reached says so.",
  tags: ["money-pots", "transaction-row", "card"],
  frame: { height: 620 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-pot='daily']" },
    { click: "[data-pot='gift']" },
    { expect: ["[data-pot='gift'] [data-pot-amount]", "€120"] },
    { expect: ["[data-slot='transaction-row']", "Everyday to Gift"] },
    { expect: ["[data-testid='goal']", "Gift is complete"] },
  ],
});
