import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DeliveryPicker: Until it is free",
  summary: "Tap a day, slide along them, or pick the order up. One more mug and the delivery is free: the bar gets there first, then the columns sink.",
  tags: ["delivery-picker", "card", "button"],
  status: "experimental",
  frame: { height: 600 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-delivery-summary]", "Tuesday, Dec 29, 12 to 17"] },
    { click: "[data-slot='delivery-picker-day']:nth-of-type(5)" },
    { expect: ["[data-delivery-summary]", "Monday, Dec 28, 12 to 17"] },
    { expect: ["[data-delivery-cost]", "€4.90"] },
    { click: "[data-slot='delivery-picker-option']:nth-of-type(3)" },
    { expect: ["[data-delivery-cost]", "€6.90"] },
    { click: "#mug" },
    { expect: ["[data-delivery-goal-text]", "Delivery is on us"] },
    { matches: "[data-slot='delivery-picker'][data-free]" },
    { expect: ["[data-delivery-cost]", "€2.00"] },
    { click: "[data-slot='delivery-picker-ways'] [data-slot='segment-item']:nth-of-type(2)" },
    { expect: ["[data-delivery-summary]", "Monday, Dec 28, Corner shop"] },
    { expect: ["[data-delivery-cost]", "Free"] },
  ],
});
