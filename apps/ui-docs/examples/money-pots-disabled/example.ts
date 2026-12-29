import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MoneyPots: Disabled",
  summary: "The first two pots cannot be moved at all. In the second row only the deposit is locked, the others still work.",
  tags: ["money-pots"],
  status: "experimental",
  frame: { height: 760 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "#all [data-pot='daily']:disabled" },
    { matches: "#one [data-pot='deposit']:disabled" },
    { click: "#one [data-pot='daily']" },
    { attr: ["#one [data-pot='daily']", "aria-pressed", "true"] },
  ],
});
