import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AnswerVersions: Controlled",
  summary: "A signal of the app says which answer is shown. A button elsewhere brings the first one back.",
  tags: ["answer-versions"],
  status: "experimental",
  frame: { height: 300, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#first" }, { expect: ["[data-slot=answer-versions-count]", "1 of 3"] }],
});
