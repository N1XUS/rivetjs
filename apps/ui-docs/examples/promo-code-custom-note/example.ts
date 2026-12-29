import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PromoCode: Custom Note",
  summary: "A refused code has a link to the terms beside its reason.",
  tags: ["promo-code", "link"],
  status: "experimental",
  frame: { height: 160 },
  show: ["src/routes/index.tsx"],
  test: [
    { fill: ["[data-slot='promo-code-input']", "student"] },
    { press: ["[data-slot='promo-code-input']", "Enter"] },
    { expect: ["[data-slot='promo-code-note']", "STUDENT needs a student account."] },
    { expect: ["[data-slot='promo-code-note'] a", "Read the terms"] },
    { fill: ["[data-slot='promo-code-input']", "students"] },
    { matches: "[data-slot='promo-code-note']:not(:has(a))" },
  ],
});
