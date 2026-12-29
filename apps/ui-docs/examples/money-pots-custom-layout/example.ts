import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MoneyPots: Custom layout",
  summary: "A button of the app moves what is missing with the same flight, and the words stand below.",
  tags: ["money-pots", "button"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#fill" },
    { expect: ["[data-pot='trip'] [data-pot-amount]", "$900"] },
    { expect: ["[data-pot='daily'] [data-pot-amount]", "$550"] },
    { matches: "#fill:disabled" },
  ],
});
