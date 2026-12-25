import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PromoCode: In a form",
  summary: "Enter asks about the code and does not send the form. The form carries the code under its name.",
  tags: ["promo-code", "button", "form"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [
    { fill: ["[data-slot='promo-code-input']", " team 5 "] },
    { press: ["[data-slot='promo-code-input']", "Enter"] },
    { matches: "[data-slot='promo-code'][data-state=accepted]" },
    { expect: ["#sent", ""] },
    { click: "[type=submit]" },
    { expect: ["#sent", "Booked with TEAM5"] },
  ],
});
