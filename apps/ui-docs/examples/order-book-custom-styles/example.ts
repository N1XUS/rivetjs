import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "OrderBook: Tailwind CSS",
  summary: "Higher rows, other colours for the sides, and square bars.",
  tags: ["order-book"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "[data-slot='order-book']" }],
});
