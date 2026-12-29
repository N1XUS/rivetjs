import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DeliveryPicker: A day and a time",
  summary: "Tap a day or slide along them.",
  tags: ["delivery-picker"],
  status: "experimental",
  frame: { height: 330 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "[data-slot='delivery-picker-day']:nth-of-type(2)" }, { expect: ["[data-delivery-cost]", "€4.90"] }],
});
