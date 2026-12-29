import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PromoCode: When no answer comes",
  summary: "The first try and the first removal fail. The code stays where it was, with the reason under it.",
  tags: ["promo-code", "card"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [
    { fill: ["[data-slot='promo-code-input']", "FRIEND"] },
    { press: ["[data-slot='promo-code-input']", "Enter"] },
    { expect: ["[data-slot='promo-code-note']", "No connection. Your code is kept, try again."] },
    { press: ["[data-slot='promo-code-input']", "Enter"] },
    { matches: "[data-slot='promo-code'][data-state=accepted]" },
    { click: "[data-slot='promo-code-remove']" },
    { matches: "[data-slot='promo-code'][data-state=accepted][data-note=failed]" },
    { click: "[data-slot='promo-code-remove']" },
    { matches: "[data-slot='promo-code'][data-state=idle]" },
  ],
});
