import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MoneyPots: Tailwind CSS",
  summary: "Lower glasses by variable, square corners and quiet sizes by class.",
  tags: ["money-pots"],
  status: "experimental",
  frame: { height: 380 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "[data-pot='daily']" }, { click: "[data-pot='trip']" }, { expect: ["[data-pot='trip'] [data-pot-amount]", "$330"] }],
});
