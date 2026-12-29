import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "CashflowLine: Until payday",
  summary: "Drag a bill to another day and the line, the lowest point and the words above follow. Point at the line to read a day.",
  tags: ["cashflow-line", "card"],
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot='cashflow-line-headline']", "You run out on December 23"] },
    { press: ["[data-cashflow-item='gifts']", "PageUp"] },
    { expect: ["[data-slot='cashflow-line-headline']", "You make it to December 31"] },
    { attr: ["[data-cashflow-item='gifts']", "aria-valuetext", "December 30"] },
    { press: ["[data-cashflow-item='gifts']", "Home"] },
    { attr: ["[data-slot='cashflow-line']", "data-out", "true"] },
  ],
});
