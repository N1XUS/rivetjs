import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PriceTicker",
  summary: "Three prices against yesterday's close. A line of the last prices comes with each.",
  tags: ["price-ticker"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[data-price-row='fern']", "€48.12"] }, { expect: ["[data-price-row='moss'] [data-price-change]", "-2.1%"] }],
});
