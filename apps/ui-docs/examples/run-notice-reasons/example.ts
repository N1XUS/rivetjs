import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RunNotice: Reasons",
  summary: "Another reason changes the words in the same line. A connection that is back needs no button.",
  tags: ["run-notice"],
  status: "experimental",
  frame: { height: 220, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#failed" }, { expect: ["[data-slot=run-notice-text]", "Something broke"] }, { click: "#restored" }, { matches: "[data-reason=restored]" }],
});
