import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PriceRange: Disabled",
  summary: "The range can be read, but not changed.",
  tags: ["price-range"],
  status: "experimental",
  frame: { height: 290 },
  show: ["src/routes/index.tsx"],
  test: [{ attr: ["[data-slot='price-range']", "data-disabled", "true"] }],
});
