import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "CashflowLine: Help from savings",
  summary: "Money moved out of a pot fills the hole in the month.",
  tags: ["cashflow-line", "money-pots", "card"],
  frame: { height: 860 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot='cashflow-line-headline']", "You run out on December 23"] },
    { click: "[data-pot='savings']" },
    { click: "[data-pot='daily']" },
    { expect: ["[data-slot='cashflow-line-headline']", "You make it to December 31"] },
  ],
});
