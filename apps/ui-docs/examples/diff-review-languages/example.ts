import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DiffReview: Languages",
  summary: "Words of another language; code stays left to right on a page that reads from the right.",
  tags: ["diff-review"],
  status: "experimental",
  frame: { height: 560, auto: true },
  show: ["src/routes/index.tsx", "src/rent.ts"],
  test: [{ expect: ["[data-slot=diff-review-count]", "2 zu prüfen"] }],
});
