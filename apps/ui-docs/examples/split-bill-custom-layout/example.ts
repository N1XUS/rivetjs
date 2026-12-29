import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SplitBill: Custom layout",
  summary: "The bar alone in a card, with one sentence from the hook under it.",
  tags: ["split-bill", "card"],
  status: "experimental",
  frame: { height: 220 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#mine", "You pay $20.00 of $60.00"] },
    { click: "#less" },
    { expect: ["#mine", "You pay $10.00 of $60.00"] },
    // The first press on a block leaves it where the button put it.
    { click: "[data-split-part='noor']" },
    { attr: ["[data-split-part='noor'] > [data-split-fill]", "style", "transform: translateX(calc(58.333% + 3.333px));"] },
  ],
});
