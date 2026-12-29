import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CurrencySwap: Tailwind CSS",
  summary: "Outlined sides, smaller numbers, another colour for the button.",
  tags: ["currency-swap"],
  status: "experimental",
  frame: { height: 280 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "[data-slot='currency-swap']" }],
});
