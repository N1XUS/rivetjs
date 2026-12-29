import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PromoCode: Another Format",
  summary: "A gift card has two groups of four. The dash is written for you, and every state is shown under the pill.",
  tags: ["promo-code"],
  status: "experimental",
  frame: { height: 200 },
  show: ["src/routes/index.tsx"],
  test: [
    { fill: ["[data-slot='promo-code-input']", "abcd 1234"] },
    { press: ["[data-slot='promo-code-input']", "Enter"] },
    { matches: "[data-slot='promo-code'][data-state=accepted]" },
    { expect: ["[data-slot='promo-code-text']", "ABCD-1234"] },
    { expect: ["#state", "accepted"] },
  ],
});
