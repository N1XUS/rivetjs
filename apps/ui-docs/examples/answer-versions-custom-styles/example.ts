import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AnswerVersions: Custom Styles",
  summary: "The arrows in a soft pill at the start of the row.",
  tags: ["answer-versions"],
  status: "experimental",
  frame: { height: 300, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "[data-slot=answer-versions-pager]" }],
});
