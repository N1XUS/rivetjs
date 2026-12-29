import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DiffReview: Custom Layout",
  summary: "A foot of its own with one button for everything that still waits, made with the hook.",
  tags: ["diff-review"],
  status: "experimental",
  frame: { height: 520, auto: true },
  show: ["src/routes/index.tsx", "src/rent.ts"],
  test: [{ click: "#rest" }, { expect: ["[data-slot=diff-review-count]", "Both kept"] }],
});
