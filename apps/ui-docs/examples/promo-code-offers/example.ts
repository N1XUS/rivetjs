import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PromoCode: Offers",
  summary: "A press writes the code into the pill and asks about it. STUDENT needs a student account and is refused.",
  tags: ["promo-code"],
  status: "experimental",
  frame: { height: 210 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-slot='promo-code-offer']:nth-of-type(2)" },
    { expect: ["[data-slot='promo-code-note']", "STUDENT needs a student account."] },
    { click: "[data-slot='promo-code-offer']:nth-of-type(1)" },
    { matches: "[data-slot='promo-code'][data-state=accepted]" },
    { expect: ["[data-slot='promo-code-offer']:nth-of-type(1)", "SPRING10 in use"] },
  ],
});
