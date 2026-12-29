import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SplitBill: Custom person",
  summary: "Who has paid has a badge, and a button beside each row gives that person half of the bill.",
  tags: ["split-bill", "chip"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-split-person=mia]", "Paid"] },
    { click: "[aria-label='Half for Noor']" },
    { expect: ["[data-split-person=noor]", "$30.00"] },
    { expect: ["[data-split-person=mia]", "$15.00"] },
  ],
});
