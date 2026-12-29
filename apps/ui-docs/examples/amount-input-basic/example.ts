import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AmountInput: Usage",
  summary: "Type an amount and send it. A press on the balance takes all of it.",
  tags: ["amount-input"],
  status: "experimental",
  frame: { height: 600 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "[data-amount-key='4']" }, { click: "[data-amount-key='2']" }, { expect: ["[data-amount-send]", "Send €42"] }],
});
