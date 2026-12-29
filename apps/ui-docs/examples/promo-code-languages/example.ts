import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PromoCode: Languages",
  summary: "German words and amounts. The field leaves the word at its end as much room as it needs.",
  tags: ["promo-code"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [
    { fill: ["[data-slot='promo-code-input']", "herbst"] },
    { click: "[data-slot='promo-code-apply']" },
    { matches: "[data-slot='promo-code'][data-state=accepted]" },
    { expect: ["[data-slot='promo-code-discount']", "HERBST"] },
  ],
});
