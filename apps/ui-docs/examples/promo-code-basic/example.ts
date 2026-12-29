import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PromoCode",
  summary: "SPRING10 is accepted, any other code is refused with a reason.",
  tags: ["promo-code"],
  status: "experimental",
  frame: { height: 150 },
  show: ["src/routes/index.tsx"],
  test: [
    { fill: ["[data-slot='promo-code-input']", "winter"] },
    { press: ["[data-slot='promo-code-input']", "Enter"] },
    { expect: ["[data-slot='promo-code-note']", "There is no code WINTER."] },
    { fill: ["[data-slot='promo-code-input']", "spring10"] },
    { click: "[data-slot='promo-code-apply']" },
    { matches: "[data-slot='promo-code'][data-state=accepted]" },
  ],
});
