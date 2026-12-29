import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ScrubChart: Languages",
  summary: "Numbers and percent follow the language of the page, dates are formatted by the app. Time still runs from left to right.",
  tags: ["scrub-chart", "i18n-provider"],
  status: "experimental",
  frame: { height: 380 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[data-slot=scrub-chart-value]", "٣٧٫٢"] }],
});
