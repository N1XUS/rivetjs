import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DeliveryPicker: In Ukrainian",
  summary: "Dates, prices and all words of another language, four places in two rows, and names that need two lines.",
  tags: ["delivery-picker", "card", "i18n"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-delivery-goal-text]", "до безкоштовної доставки"] },
    { click: "[data-slot='delivery-picker-day']:nth-of-type(3)" },
    { expect: ["[data-delivery-cost]", "60"] },
    { click: "[data-slot='delivery-picker-option']:nth-of-type(4)" },
    { expect: ["[data-delivery-summary]", "Поштомат на вокзалі"] },
  ],
});
