import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CurrencySwap: Disabled",
  summary: "Both amounts can be read, but not changed.",
  tags: ["currency-swap"],
  status: "experimental",
  frame: { height: 350 },
  show: ["src/routes/index.tsx"],
  test: [{ attr: ["[data-slot='currency-swap']", "data-disabled", "true"] }],
});
