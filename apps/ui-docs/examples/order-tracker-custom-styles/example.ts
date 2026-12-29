import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "OrderTracker: Tailwind CSS",
  summary: "Another color, a smaller round parcel and a thinner window, from classes on the root and on its parts.",
  tags: ["order-tracker"],
  status: "experimental",
  frame: { height: 360 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "[data-slot='order-tracker'].bg-surface" }, { expect: ["[data-order-title]", "Nearby"] }],
});
