import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AnswerVersions: Languages",
  summary: "Right to left: arrows, order and the way of the text are turned round.",
  tags: ["answer-versions"],
  status: "experimental",
  frame: { height: 260, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot=answer-versions-count]", "2 من 2"] },
    { click: "[data-slot=answer-versions-pager] button" },
    { expect: ["[data-slot=answer-versions-count]", "1 من 2"] },
  ],
});
