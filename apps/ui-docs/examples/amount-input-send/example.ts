import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "AmountInput: Sending money",
  summary: "Who gets it on top, the amount in the middle, the keypad below. The button waits for the bank and shows what is left.",
  tags: ["amount-input", "avatar"],
  frame: { height: 620 },
  show: ["src/routes/index.tsx"],
  test: [
    { tap: "[data-amount-key='2']" },
    { tap: "[data-amount-key='5']" },
    { expect: ["[data-slot='amount-input-number']", "€25"] },
    { expect: ["[data-slot='amount-input-send']", "Send €25"] },
    { swipe: ["[data-amount-key='8']", 0, -60] },
    { expect: ["[data-slot='amount-input-send']", "Send €25"] },
    { tap: "[data-slot='amount-input-send']" },
    { attr: ["[data-slot='amount-input']", "data-state", "sent"] },
    { expect: ["[data-slot='amount-input-status']", "Sent. Balance €1,215.50"] },
    { click: "[data-slot='amount-input-done']" },
    { expect: ["[data-slot='amount-input-balance']", "€1,215.50"] },
    { press: ["[data-slot='amount-input-field']", "7"] },
    { expect: ["[data-slot='amount-input-number']", "€7"] },
  ],
});
