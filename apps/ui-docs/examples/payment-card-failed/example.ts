import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "PaymentCard: When the bank says no",
  summary: "The first request for the details and the first freeze are refused. The card says so where it happened, and the second try works.",
  tags: ["payment-card"],
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-slot='payment-card-turn']" },
    { attr: ["[data-slot='payment-card']", "data-reveal", "failed"] },
    { expect: ["[data-slot='payment-card-number']", "No details. Try again"] },
    { click: "[data-slot='payment-card-number']" },
    { expect: ["[data-slot='payment-card-number']", "4000 0027 6000 3184"] },
    { click: "[data-slot='payment-card-freeze']" },
    { expect: ["[data-slot='payment-card-status']", "Couldn’t freeze the card. Try again."] },
    { click: "[data-slot='payment-card-freeze']" },
    { attr: ["[data-slot='payment-card']", "data-frozen", "true"] },
  ],
});
