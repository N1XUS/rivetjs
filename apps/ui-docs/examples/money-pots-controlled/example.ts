import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MoneyPots: Controlled",
  summary: "The amounts are yours: a move writes them, the sum reads them, and Pay day fills the first pot from outside.",
  tags: ["money-pots", "button"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#pay" },
    { expect: ["[data-pot='daily'] [data-pot-amount]", "$1,040"] },
    { expect: ["#sum", "$1,320"] },
    { click: "[data-pot='daily']" },
    { click: "[data-pot='trip']" },
    { expect: ["[data-pot='trip'] [data-pot-amount]", "$330"] },
    { expect: ["#sum", "$1,320"] },
  ],
});
