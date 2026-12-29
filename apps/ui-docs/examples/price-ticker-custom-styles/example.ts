import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PriceTicker: Tailwind CSS",
  summary: "Lower rows, other colours and a font of your own, by classes and variables.",
  tags: ["price-ticker"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[data-price-row='fern'] [data-price-value]", "€48.12"] }],
});
