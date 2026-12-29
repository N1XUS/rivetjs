import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DiffReview: Long File",
  summary: "Unchanged lines far from a change are folded. A press shows them.",
  tags: ["diff-review"],
  status: "experimental",
  frame: { height: 520, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "button[data-slot=diff-review-fold]" },
    { click: "button[data-slot=diff-review-fold]" },
    { expect: ["[data-slot=diff-review-content]", "Harbour Street"] },
  ],
});
