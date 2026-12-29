import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SplitBill: Disabled",
  summary: "Already paid: who gave how much can be read, but not changed.",
  tags: ["split-bill"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "[data-slot='split-bill'][data-disabled=true]" }, { expect: ["[data-split-person=mia]", "€32.50"] }],
});
