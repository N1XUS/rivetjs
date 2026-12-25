import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "MoneyPots: Three pots",
  summary: "Pull a drop out of one pot into another, or press the two one after the other. The amount below says how much a drop holds.",
  tags: ["money-pots", "card"],
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-pot='bike']" },
    { attr: ["[data-pot='bike']", "aria-pressed", "true"] },
    { expect: ["[data-slot='money-pots-status']", "€50 from Bike. Where to?"] },
    { click: "[data-pot='lisbon']" },
    { expect: ["[data-pot='lisbon'] [data-pot-amount]", "€690"] },
    { expect: ["[data-slot='money-pots-status']", "€50 from Bike to Lisbon"] },
    { click: "[data-slot='money-pots-size']:last-child" },
    { click: "[data-pot='roof']" },
    { press: ["[data-pot='roof']", "Escape"] },
    { expect: ["[data-slot='money-pots-status']", "€100 back in Roof"] },
    { expect: ["[data-pot='roof'] [data-pot-amount]", "€2,150"] },
  ],
});
