import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AmountInput: Custom button and result",
  summary: "Face ID on the button, and what comes after it: a receipt and one more payment.",
  tags: ["amount-input", "button"],
  status: "experimental",
  frame: { height: 620 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-amount-send]", "Pay €42.90"] },
    { click: "[data-amount-send]" },
    { expect: ["[data-amount-result]", "€42.90 to Kaffee Nord"] },
    { click: "#again" },
    { expect: ["[data-amount-text]", "€0"] },
  ],
});
