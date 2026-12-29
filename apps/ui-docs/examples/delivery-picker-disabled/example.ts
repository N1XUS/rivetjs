import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DeliveryPicker: Disabled",
  summary: "The choice can be read, but not changed.",
  tags: ["delivery-picker"],
  status: "experimental",
  frame: { height: 330 },
  show: ["src/routes/index.tsx"],
  test: [{ attr: ["[data-slot='delivery-picker']", "data-disabled", "true"] }],
});
