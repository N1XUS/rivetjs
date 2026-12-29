import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MoneyPots: Own amount",
  summary: "The size of a drop comes from a select of the app, through one signal.",
  tags: ["money-pots", "native-select"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { press: ["select", "$"] },
    { matches: "option[value='20000']:checked" },
    { click: "[data-pot='daily']" },
    { expect: ["[data-slot='money-pots-status']", "$200 from Everyday. Where to?"] },
    { click: "[data-pot='trip']" },
    { expect: ["[data-pot='trip'] [data-pot-amount]", "$480"] },
  ],
});
