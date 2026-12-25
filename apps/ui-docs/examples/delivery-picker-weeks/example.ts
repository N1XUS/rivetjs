import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DeliveryPicker: Two weeks",
  summary: "More days than fit. The list scrolls like any other, and half a day at its end says that there is more. A mouse can pull it.",
  tags: ["delivery-picker", "card"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "[data-slot='delivery-picker-days'][data-scrolls]" },
    { click: "[data-slot='delivery-picker-day']:nth-of-type(4)" },
    { expect: ["[data-delivery-summary]", "Thursday, Jan 7, 8 to 12"] },
  ],
});
