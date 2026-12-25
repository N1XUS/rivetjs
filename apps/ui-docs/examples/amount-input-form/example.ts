import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "AmountInput: Top up in a form",
  summary: "Without the keypad people type on their own keyboard. Three presets write to the same signal, and the form sends the field.",
  tags: ["amount-input", "card", "button"],
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { fill: ["[data-slot='amount-input-field']", "12,5"] },
    { expect: ["[data-slot='amount-input-number']", "$12.5"] },
    { click: "#preset-5000" },
    { expect: ["[data-slot='amount-input-number']", "$50"] },
    { click: "[type=submit]" },
    { expect: ["#booked", "$50.00 is on its way to your card"] },
  ],
});
