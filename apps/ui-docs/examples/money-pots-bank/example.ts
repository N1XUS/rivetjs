import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "MoneyPots: The bank answers",
  summary: "The pots wait for a promise. Money out of a locked pot is refused, and the drop flies back to where it came from.",
  tags: ["money-pots", "card"],
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-pot='daily']" },
    { click: "[data-pot='trip']" },
    { expect: ["[data-pot='trip'] [data-pot-amount]", "€380"] },
    { click: "[data-pot='fixed']" },
    { click: "[data-pot='trip']" },
    { expect: ["[data-slot='money-pots-status']", "Locked until June. €100 stays in 12 months"] },
    { expect: ["[data-pot='fixed'] [data-pot-amount]", "€1,500"] },
  ],
});
