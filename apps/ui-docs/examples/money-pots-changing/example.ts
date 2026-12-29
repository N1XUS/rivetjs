import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MoneyPots: Pots that come and go",
  summary: "Add a pot and fill it at once. The others keep their colour, their water and their amount.",
  tags: ["money-pots", "button"],
  status: "experimental",
  frame: { height: 440 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#add" },
    { expect: ["[data-pot='bike'] [data-pot-amount]", "$0"] },
    { click: "[data-pot='daily']" },
    { click: "[data-pot='bike']" },
    { expect: ["[data-pot='bike'] [data-pot-amount]", "$50"] },
    { expect: ["[data-pot='daily'] [data-pot-amount]", "$690"] },
  ],
});
