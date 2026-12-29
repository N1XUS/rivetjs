import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AnswerVersions: Usage",
  summary: "Go back and forth between three answers, or ask for one more.",
  tags: ["answer-versions", "streaming-text"],
  status: "experimental",
  frame: { height: 300, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot=answer-versions-count]", "3 of 3"] },
    { click: "[data-slot=answer-versions-pager] button" },
    { expect: ["[data-slot=answer-versions-count]", "2 of 3"] },
    { click: "[data-slot=answer-versions-again]" },
    { expect: ["[data-slot=answer-versions-count]", "4 of 4"] },
  ],
});
