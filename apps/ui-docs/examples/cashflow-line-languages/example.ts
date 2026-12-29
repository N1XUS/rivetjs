import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CashflowLine: Two weeks in German",
  summary: "Fourteen days, another language, days with their weekday.",
  tags: ["cashflow-line"],
  status: "experimental",
  frame: { height: 440 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot='cashflow-line-headline']", "Es reicht bis Sonntag, 14. Juni"] },
    { press: ["[data-cashflow-item='miete']", "End"] },
    { attr: ["[data-cashflow-item='miete']", "aria-valuetext", "Sonntag, 14. Juni"] },
  ],
});
