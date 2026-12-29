import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DeliveryPicker: Custom layout",
  summary: "The total on top, icons on the ways, a link under the goal.",
  tags: ["delivery-picker", "card"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "[data-slot='segment-item']:nth-of-type(2)" }, { expect: ["#total", "€89.90"] }],
});
