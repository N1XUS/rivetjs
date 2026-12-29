import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PromoCode: Custom Layout",
  summary: "The accepted code is a row of the bill with its own button. The heading reads the state from the hook.",
  tags: ["promo-code", "card", "button"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#heading", "Your basket"] },
    { fill: ["[data-slot='promo-code-input']", "welcome"] },
    { press: ["[data-slot='promo-code-input']", "Enter"] },
    { expect: ["#heading", "WELCOME is in"] },
    { expect: ["del", "$64.00"] },
    { click: "#away" },
    { expect: ["#heading", "Your basket"] },
  ],
});
