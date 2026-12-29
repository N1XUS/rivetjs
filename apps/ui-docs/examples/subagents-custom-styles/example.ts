import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Subagents: Custom Styles",
  summary: "Small corners, a line instead of a shadow, rows that stand closer.",
  tags: ["subagents"],
  status: "experimental",
  frame: { height: 320, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "[data-slot=subagents-item]" }],
});
