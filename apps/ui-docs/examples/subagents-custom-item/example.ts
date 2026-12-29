import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Subagents: Custom Item",
  summary: "What each one has read at the end of its row, and a link to what one of them found.",
  tags: ["subagents"],
  status: "experimental",
  frame: { height: 330, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[data-slot=subagents-item]", "40 pages"] }, { matches: "#found" }],
});
