import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PromoCode: Down to the total",
  summary: "SPRING10 takes a tenth off and the delivery becomes free. Any other code is refused with a reason. The amounts change one after the other.",
  tags: ["promo-code", "card"],
  status: "experimental",
  frame: { height: 430 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-slot='promo-code-input']" },
    { fill: ["[data-slot='promo-code-input']", "winter"] },
    { press: ["[data-slot='promo-code-input']", "Enter"] },
    { expect: ["[data-slot='promo-code-note']", "WINTER ended on March 1."] },
    { fill: ["[data-slot='promo-code-input']", "spring10"] },
    { click: "[data-slot='promo-code-apply']" },
    { matches: "[data-slot='promo-code'][data-state=accepted]" },
    { expect: ["[data-total] [data-slot='promo-code-amount']", "€106.20"] },
    { expect: ["[data-slot='promo-code-discount']", "SPRING10"] },
    { click: "[data-slot='promo-code-remove']" },
    { expect: ["[data-total] [data-slot='promo-code-amount']", "€122.90"] },
  ],
});
