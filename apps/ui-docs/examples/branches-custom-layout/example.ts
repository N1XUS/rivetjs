import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Branches: Custom Layout",
  summary: "Status on top, the graph under it, one button of the app that merges.",
  tags: ["branches"],
  status: "experimental",
  frame: { height: 420, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ click: "button:has-text('Merge 2 commits')" }, { matches: "[data-branches-row='d41f8a2']" }, { matches: "[data-slot=button][disabled]" }],
});
