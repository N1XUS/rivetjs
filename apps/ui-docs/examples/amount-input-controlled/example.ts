import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AmountInput: Controlled",
  summary: "The amount is a signal of the app: the fee and the text follow it, and the button outside sets it.",
  tags: ["amount-input"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "[data-amount-key='5']" }, { expect: ["#sum", "€5.00 + €0.50 fee"] }, { click: "#clear" }, { expect: ["#sum", "€0.00"] }],
});
