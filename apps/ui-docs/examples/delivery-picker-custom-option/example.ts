import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DeliveryPicker: Custom option",
  summary: "Pick-up points with a picture and a link to the map. The link does not choose the place.",
  tags: ["delivery-picker", "card"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "[data-slot='delivery-picker-option']:nth-of-type(2)" }, { expect: ["[data-delivery-summary]", "Station"] }],
});
