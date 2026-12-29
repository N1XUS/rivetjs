import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Subagents: Languages",
  summary: "All words in another language, on a page that reads from the right.",
  tags: ["subagents"],
  status: "experimental",
  frame: { height: 330, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[data-slot=subagents-title]", "المساعدون يعملون"] }],
});
