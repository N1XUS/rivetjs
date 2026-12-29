import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PriceRange: Price on the handle",
  summary: "A bubble over each handle. It grows while a finger holds it.",
  tags: ["price-range"],
  status: "experimental",
  frame: { height: 290 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["#from", "€40"] }, { press: ["[data-price-handle='from'] input", "ArrowRight"] }, { expect: ["#from", "€45"] }],
});
