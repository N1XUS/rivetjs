import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PriceTicker: Languages",
  summary: "Another language, its numbers and its words, here with four digits.",
  tags: ["price-ticker"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[data-price-row='usd'] [data-price-value]", "1,0834"] }, { attr: ["[data-slot='price-ticker-pause']", "aria-label", "Anhalten"] }],
});
