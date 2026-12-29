import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DiffReview: Custom Line",
  summary: "Lines with the colours of a highlighter. Grounds, signs and motion stay.",
  tags: ["diff-review"],
  status: "experimental",
  frame: { height: 480, auto: true },
  show: ["src/routes/index.tsx", "src/rent.ts"],
  test: [{ matches: "[data-slot=diff-review-line] code span.text-success-soft-foreground" }],
});
