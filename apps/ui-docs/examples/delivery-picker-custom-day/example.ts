import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DeliveryPicker: Custom day",
  summary: "A leaf on the days when the van is in the street anyway, and the word Today in place of a date.",
  tags: ["delivery-picker"],
  status: "experimental",
  frame: { height: 350 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot='delivery-picker-day']", "Today"] },
    { click: "[data-slot='delivery-picker-day']:nth-of-type(3)" },
    { expect: ["#green", "Greener day"] },
  ],
});
