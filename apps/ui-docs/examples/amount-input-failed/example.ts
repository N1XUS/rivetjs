import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "AmountInput: When it does not go through",
  summary: "The bank refuses the first try. The amount stays, the reason stands under it, and the button offers another try.",
  tags: ["amount-input"],
  frame: { height: 620 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-slot='amount-input-send']" },
    { expect: ["[data-slot='amount-input-error']", "No connection to the bank"] },
    { expect: ["[data-slot='amount-input-send']", "Try again"] },
    { expect: ["[data-slot='amount-input-number']", "€48.50"] },
    { click: "[data-slot='amount-input-send']" },
    { attr: ["[data-slot='amount-input']", "data-state", "sent"] },
  ],
});
