import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RunNotice: Usage",
  summary: 'An answer that was stopped. "Continue" folds the line away, and the text goes on from the same word.',
  tags: ["run-notice", "streaming-text"],
  status: "experimental",
  frame: { height: 330, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot=run-notice-text]", "You stopped here"] },
    { click: "[data-slot=run-notice-action]" },
    { absent: "[data-slot=run-notice][data-open]" },
    { click: "#stop" },
    { matches: "[data-slot=run-notice][data-open]" },
  ],
});
