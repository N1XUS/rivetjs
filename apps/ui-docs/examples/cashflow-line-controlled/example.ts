import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CashflowLine: Controlled",
  summary: "The app holds the bills. It hears where one was let go, can put them back and can add one.",
  tags: ["cashflow-line", "button"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [
    { press: ["[data-cashflow-item='rent']", "PageUp"] },
    { expect: ["#said", "Rent is on 2026-12-22"] },
    { click: "#add" },
    { matches: "[data-cashflow-item='gym']" },
    { click: "#back" },
    { attr: ["[data-cashflow-item='rent']", "aria-valuetext", "December 15"] },
    { absent: "[data-cashflow-item='gym']" },
  ],
});
