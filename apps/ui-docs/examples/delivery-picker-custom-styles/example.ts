import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DeliveryPicker: Tailwind CSS",
  summary: "Another colour, lower columns and square options.",
  tags: ["delivery-picker"],
  status: "experimental",
  frame: { height: 290 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "[data-slot='delivery-picker']" }],
});
