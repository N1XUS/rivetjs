import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Showcase: Shop",
  summary:
    "One order from the first look to the door: a price range over the products, a bag with a delivery day and a promo code, and the parcel on its way in the window that was chosen.",
  tags: ["showcase", "price-range", "promo-code", "delivery-picker", "order-tracker", "number-stepper", "segment"],
  status: "experimental",
  frame: { height: 960 },
  show: ["src/routes/index.tsx", "src/goods.ts"],
  test: [
    { viewport: [390, 844] },
    { click: "[aria-label='Put Mug No. 3 into the bag']" },
    { expect: ["#open-bag", "4"] },
    { click: "#open-bag" },
    { expect: ["[data-delivery-goal-text]", "€10.00 to free delivery"] },
    { click: "[data-slot='delivery-picker-day']:nth-of-type(5)" },
    { expect: ["#pay", "€114.90"] },
    { click: "[aria-label='Increase Shirt No. 4']" },
    { expect: ["[data-delivery-goal-text]", "Delivery is on us"] },
    { expect: ["#pay", "€149"] },
    { click: "#pay" },
    { expect: ["[data-order-detail]", "Monday"] },
    { expect: ["[data-order-title]", "On the way"] },
    { expect: ["[data-order-title]", "At your door"] },
    { matches: "[data-slot='order-tracker'][data-parcel=delivered]" },
    { click: "#again" },
    { expect: ["#open-bag", "0"] },
  ],
});
