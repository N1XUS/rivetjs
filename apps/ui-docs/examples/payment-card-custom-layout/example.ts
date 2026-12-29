import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PaymentCard: Custom faces",
  summary: "A bank and a network on the front, a number in groups of 4, 6 and 5, and an IBAN beside it on the back.",
  tags: ["payment-card"],
  status: "experimental",
  frame: { height: 360 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-card-face=front]", "Nordbank"] },
    { click: "[data-slot='payment-card-turn']" },
    { expect: ["[data-card-digits]", "3700 123456 78412"] },
    { matches: "[data-card-detail=IBAN]:not(:disabled)" },
  ],
});
