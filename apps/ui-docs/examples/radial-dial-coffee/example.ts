import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RadialDial: Small dials in a form",
  summary: "Two small dials with form names. The ratio between them is worked out while you turn.",
  tags: ["radial-dial", "form", "card", "button"],
  status: "experimental",
  frame: { height: 660 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#ratio", "1 : 16.7"] },
    { swipe: ["#grams [data-at='20']", 40, 10] },
    { attr: ["#grams", "data-active", null] },
    { press: ["#grams input", "Home"] },
    { press: ["#water input", "Home"] },
    { expect: ["#ratio", "1 : 10.0"] },
    { click: "button[type='submit']" },
    { expect: ["#saved", "Saved: 10 g of coffee, 100 g of water"] },
  ],
});
