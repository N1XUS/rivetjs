import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PromoCode: Controlled",
  summary: "Two signals hold the code and its answer. The buttons write to them, and the text reads them.",
  tags: ["promo-code", "button"],
  status: "experimental",
  frame: { height: 220 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#gift" },
    { matches: "[data-slot='promo-code'][data-state=accepted]" },
    { expect: ["#saved", "You save $25.00"] },
    { click: "#clear" },
    { matches: "[data-slot='promo-code'][data-state=idle]" },
    { expect: ["#saved", "No code"] },
  ],
});
