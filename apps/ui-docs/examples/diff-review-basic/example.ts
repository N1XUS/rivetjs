import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DiffReview: Usage",
  summary: "Keep or undo each change. Ctrl+Z (⌘Z) takes the last answer back, arrow keys go from change to change.",
  tags: ["diff-review"],
  status: "experimental",
  frame: { height: 480, auto: true },
  show: ["src/routes/index.tsx", "src/rent.ts"],
  test: [
    { expect: ["[data-slot=diff-review-count]", "2 to check"] },
    { click: "[data-slot=diff-review-actions] button:last-child" },
    { expect: ["[data-slot=diff-review-count]", "1 to check"] },
    { click: "[data-slot=diff-review-actions] button:first-child" },
    { expect: ["[data-slot=diff-review-count]", "One kept"] },
  ],
});
