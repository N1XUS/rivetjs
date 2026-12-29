import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AnswerVersions: Custom Layout",
  summary: "In one row with the other actions of a message.",
  tags: ["answer-versions", "chat-message-actions"],
  status: "experimental",
  frame: { height: 300, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ click: "[data-slot=answer-versions-pager] button" }, { expect: ["[data-slot=answer-versions-count]", "2 of 3"] }],
});
