import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SplitBill: Tailwind CSS",
  summary: "A lower bar, own colors, and a line between the people.",
  tags: ["split-bill"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "[data-split-person=mia].border-b" }, { click: "[data-slot='split-bill-even']" }, { expect: ["[data-split-person=mia]", "$30.00"] }],
});
