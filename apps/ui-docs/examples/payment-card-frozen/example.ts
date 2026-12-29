import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PaymentCard: Frozen",
  summary: "It arrives frozen from the server. Unfreeze it, and the ice melts.",
  tags: ["payment-card"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "[data-slot='payment-card'][data-frozen=true]" },
    { click: "[data-slot='payment-card-freeze']" },
    { matches: "[data-slot='payment-card']:not([data-frozen])" },
  ],
});
