import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DiffReview: From a Patch",
  summary: "A unified diff, as git and models write it. Lines the patch leaves out are named, not shown.",
  tags: ["diff-review"],
  status: "experimental",
  frame: { height: 420, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[data-slot=diff-review-fold]", "11 unchanged lines"] }, { expect: ["[data-slot=diff-review-file]", "src/price.ts"] }],
});
