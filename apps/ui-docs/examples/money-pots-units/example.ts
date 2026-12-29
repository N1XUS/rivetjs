import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MoneyPots: Another unit",
  summary: "Not only money: formatAmount writes every amount, here the hours of a week.",
  tags: ["money-pots"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-pot='work'] [data-pot-amount]", "32 h"] },
    { click: "[data-pot='work']" },
    { expect: ["[data-slot='money-pots-status']", "4 h from Work. Where to?"] },
    { click: "[data-pot='free']" },
    { expect: ["[data-pot='free'] [data-pot-amount]", "14 h"] },
  ],
});
