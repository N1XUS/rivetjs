import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MoneyPots: Custom pot",
  summary: "A picture stands in the water, and the line below says how far it is to the goal.",
  tags: ["money-pots", "icon"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-pot='trip']" },
    { click: "[data-pot='bike']" },
    { expect: ["[data-pot='bike'] em", "33% there"] },
    { matches: "[data-pot='bike'] [data-pot-tank] svg" },
  ],
});
