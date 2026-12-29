import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PriceRange: Tailwind CSS",
  summary: "Another colour and height by variables, square fields by classes.",
  tags: ["price-range"],
  status: "experimental",
  frame: { height: 250 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "[data-slot='price-range-graph']" }],
});
