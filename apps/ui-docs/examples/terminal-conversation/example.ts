import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Terminal: A Conversation with an Agent",
  summary:
    "Six parts in one conversation: helpers, an answer with versions that can be stopped, a point to go back to, changes to check, and the tests that run after them.",
  tags: ["terminal", "diff-review", "subagents", "run-notice", "checkpoint", "answer-versions"],
  status: "experimental",
  frame: { height: 760, auto: true },
  show: ["src/routes/index.tsx", "src/agent.ts"],
  test: [
    { expect: ["[data-slot=subagents-title]", "Helpers finished"] },
    { click: "[data-slot=diff-review-actions] button:last-child" },
    { click: "[data-slot=diff-review-actions] button:last-child" },
    { matches: "[data-slot=terminal][data-status=running]" },
    { matches: "[data-slot=terminal][data-status=passed]" },
    { click: "[data-slot=answer-versions-again]" },
    { matches: "[data-slot=subagents][data-status=running]" },
    { expect: ["[data-slot=answer-versions-count]", "3 of 3"] },
    { click: "#stop" },
    { matches: "[data-slot=run-notice][data-open]" },
    { click: "[data-slot=run-notice-action]" },
    { absent: "[data-slot=run-notice][data-open]" },
    { click: "[data-slot=checkpoint-action]" },
    { expect: ["[data-slot=checkpoint-text]", "2 messages set aside"] },
  ],
});
