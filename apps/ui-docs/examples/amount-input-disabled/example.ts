import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AmountInput: Disabled",
  summary: "The amount can be read, but not changed or sent.",
  tags: ["amount-input"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "[data-slot='amount-input'][data-disabled=true]" }, { matches: "[data-amount-send]:disabled" }],
});
