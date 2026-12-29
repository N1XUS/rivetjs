import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PriceRange: In a form",
  summary: "Two names give the form two amounts in cents. An open end sends an empty text, and Reset opens both ends.",
  tags: ["price-range", "button", "form"],
  status: "experimental",
  frame: { height: 440 },
  show: ["src/routes/index.tsx"],
  test: [
    { fill: ["[data-price-field='from']", "43"] },
    { press: ["[data-price-field='from']", "Enter"] },
    { click: "[type=submit]" },
    { expect: ["#sent", "from=4300&to="] },
    { click: "[type=reset]" },
    { click: "[type=submit]" },
    { expect: ["#sent", "from=&to="] },
  ],
});
