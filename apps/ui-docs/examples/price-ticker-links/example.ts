import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PriceTicker: Links",
  summary: "With href in an item its whole row is a link.",
  tags: ["price-ticker"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [{ attr: ["[data-price-row='fern'] a", "href", "#fern"] }],
});
