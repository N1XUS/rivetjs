import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DiffReview: Custom Styles",
  summary: "Small corners, a line instead of a shadow, larger letters and no signs.",
  tags: ["diff-review"],
  status: "experimental",
  frame: { height: 500, auto: true },
  show: ["src/routes/index.tsx", "src/rent.ts"],
  test: [{ matches: "[data-slot=diff-review-line]" }],
});
