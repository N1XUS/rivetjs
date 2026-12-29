import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PullToRefresh: Custom Styles",
  summary: "Another colour behind the list, a smaller ring, and a line that grows with the pull.",
  tags: ["pull-to-refresh"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx"],
  test: [{ swipe: ["#tides", 0, 220] }, { expect: ["#tides-status", "Just now"] }],
});
