import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PaymentCard: Usage",
  summary: "Drag it, throw it, tap it, or press Details. One tap on a detail copies it.",
  tags: ["payment-card"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "[data-slot='payment-card-turn']" }, { expect: ["[data-card-digits]", "4000 0012 3456 2841"] }],
});
