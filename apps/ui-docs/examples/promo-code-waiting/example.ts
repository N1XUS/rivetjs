import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PromoCode: A code that waits for more",
  summary: "The code is good from €100. Add a mug and it starts to work by itself; take the mug out and it waits again.",
  tags: ["promo-code", "number-stepper", "card"],
  status: "experimental",
  frame: { height: 440 },
  show: ["src/routes/index.tsx"],
  test: [
    { fill: ["[data-slot='promo-code-input']", "HUNDRED"] },
    { press: ["[data-slot='promo-code-input']", "Enter"] },
    { expect: ["[data-slot='promo-code-note']", "€11.00 more and HUNDRED takes €20 off."] },
    { click: "[data-slot='number-stepper-increment-button']" },
    { matches: "[data-slot='promo-code'][data-state=accepted]" },
    { expect: ["[data-total] [data-slot='promo-code-amount']", "€87.00"] },
    { click: "[data-slot='number-stepper-decrement-button']" },
    { matches: "[data-slot='promo-code'][data-note=waiting]" },
    { expect: ["[data-total] [data-slot='promo-code-amount']", "€89.00"] },
  ],
});
