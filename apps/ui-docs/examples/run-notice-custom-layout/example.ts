import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RunNotice: Custom Layout",
  summary: "Own words with a second button. The line still folds, and says why by its mark.",
  tags: ["run-notice"],
  status: "experimental",
  frame: { height: 180, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[data-slot=run-notice-text]", "saved up to here"] }, { matches: "#report" }],
});
