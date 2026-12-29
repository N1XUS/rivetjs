import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "PaymentCard: Card settings",
  summary: "The card arrives frozen. The switch below and the button on the card are the same thing: one signal of the app.",
  tags: ["payment-card", "cell-switch", "ruler-slider", "card"],
  frame: { height: 640 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["[data-slot='payment-card']", "data-frozen", "true"] },
    { expect: ["[data-slot='payment-card-freeze']", "Unfreeze"] },
    { click: "[data-slot='payment-card-freeze']" },
    { expect: ["[data-slot='payment-card-freeze']", "Freeze"] },
    { expect: ["[data-slot='payment-card-note']", "Online and in shops"] },
  ],
});
