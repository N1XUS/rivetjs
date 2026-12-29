import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "CashflowLine: Spend less a day",
  summary: "The same month with fewer dinners out: another daily amount, and the line goes there from where it is.",
  tags: ["cashflow-line", "slider", "card"],
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot='cashflow-line-headline']", "You run out on December 23"] },
    { press: ["[data-slot='slider'] input", "Home"] },
    { expect: ["[data-slot='cashflow-line-headline']", "You make it to December 31"] },
  ],
});
