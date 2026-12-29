import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Subagents: States",
  summary: "Every way a helper can stand. Without words of its own it says the state.",
  tags: ["subagents"],
  status: "experimental",
  frame: { height: 420, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "[data-slot=subagents-item]" }],
});
