import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ScrubChart: Custom point",
  summary: "Two days with a story on the line. Press a mark to read it, drag beside it to read the price.",
  tags: ["scrub-chart", "card"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[aria-label='Dividend, Jun 9']" },
    { expect: ["#story", "$42.10 paid out"] },
    { press: ["#shares input", "Home"] },
    { expect: ["#shares [data-slot=scrub-chart-tip]", "Jun 1"] },
  ],
});
