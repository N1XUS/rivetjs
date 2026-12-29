import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DiffReview: Controlled",
  summary: "A signal holds the answers. Buttons outside answer everything at once, and the text that is left stands below.",
  tags: ["diff-review"],
  status: "experimental",
  frame: { height: 640, auto: true },
  show: ["src/routes/index.tsx", "src/rent.ts"],
  test: [{ click: "#keep-all" }, { expect: ["[data-slot=diff-review-count]", "Both kept"] }, { expect: ["#result", "15 March"] }],
});
