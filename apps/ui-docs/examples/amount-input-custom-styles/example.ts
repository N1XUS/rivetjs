import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AmountInput: Tailwind CSS",
  summary: "A smaller number, lower keys and square corners, from classes on the root and on its parts.",
  tags: ["amount-input"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "[data-slot='amount-input'].bg-surface" }, { click: "[data-amount-key='1']" }, { expect: ["[data-amount-text]", "$1"] }],
});
