import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "PaymentCard: Details on the back",
  summary:
    "Throw the card or press Details. The number comes from the app when the back shows, one tap copies it, and it is gone when the card has turned back.",
  tags: ["payment-card", "card"],
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot='payment-card-number']", "•••• •••• •••• 2841"] },
    { click: "[data-slot='payment-card-turn']" },
    { attr: ["[data-slot='payment-card']", "data-reveal", "shown"] },
    { expect: ["[data-slot='payment-card-number']", "4000 0012 3456 2841"] },
    { expect: ["[data-slot='payment-card-code']", "318"] },
    { click: "[data-slot='payment-card-turn']" },
    { attr: ["[data-slot='payment-card']", "data-reveal", "hidden"] },
    { expect: ["[data-slot='payment-card-number']", "•••• •••• •••• 2841"] },
    { click: "[data-slot='payment-card-freeze']" },
    { attr: ["[data-slot='payment-card']", "data-frozen", "true"] },
    { expect: ["[data-slot='payment-card-note']", "Frozen. Nobody can pay with it."] },
  ],
});
