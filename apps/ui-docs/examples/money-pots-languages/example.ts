import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MoneyPots: Languages",
  summary: "Every word and number in German, the spoken ones too.",
  tags: ["money-pots"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "[data-pot='alltag']" }, { expect: ["[data-slot='money-pots-status']", "50\u00a0€ aus Alltag. Wohin?"] }],
});
