import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PriceRange: Controlled",
  summary: "A signal of the app holds the range. The buttons set it, and the handles run there.",
  tags: ["price-range", "button"],
  status: "experimental",
  frame: { height: 360 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#mid" }, { expect: ["#range", "8000 to 12000"] }, { attr: ["[data-price-handle='from'] input", "aria-valuetext", "€80"] }],
});
