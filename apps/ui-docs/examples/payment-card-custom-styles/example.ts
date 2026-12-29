import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PaymentCard: Tailwind CSS",
  summary: "A smaller card in another color with sharper corners, from classes on the root and on its parts.",
  tags: ["payment-card"],
  status: "experimental",
  frame: { height: 320 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "[data-slot='payment-card-stage'].py-2" },
    { click: "[data-slot='payment-card-turn']" },
    { matches: "[data-slot='payment-card'][data-turned=true]" },
  ],
});
