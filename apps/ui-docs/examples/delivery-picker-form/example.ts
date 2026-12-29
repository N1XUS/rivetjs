import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DeliveryPicker: In a form",
  summary: "The same price every day, so there are no columns. Days and times are radio buttons, and the form sends them without a script.",
  tags: ["delivery-picker", "form", "button", "card"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "[data-slot='delivery-picker'][data-even]" },
    { click: "[data-slot='delivery-picker-day']:nth-of-type(4)" },
    { click: "[data-slot='delivery-picker-option']:nth-of-type(2)" },
    { click: "#send" },
    { expect: ["#sent", "delivery.date=2026-12-31&delivery.option=evening&delivery.way=door"] },
  ],
});
