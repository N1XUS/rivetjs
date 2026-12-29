import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RunNotice: Languages",
  summary: "Words and the time of another language.",
  tags: ["run-notice"],
  status: "experimental",
  frame: { height: 150, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[data-slot=run-notice-text]", "Limit erreicht bis 14:05"] }],
});
