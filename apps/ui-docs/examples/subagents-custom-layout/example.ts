import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Subagents: Custom Layout",
  summary: "A head of its own, and a line below that sums up what was found, made with the hook.",
  tags: ["subagents"],
  status: "experimental",
  frame: { height: 360, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["#summary", "2 answers so far"] }],
});
