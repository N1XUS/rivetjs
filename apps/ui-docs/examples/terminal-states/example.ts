import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Terminal: States",
  summary: "At work, passed, failed and stopped by a person. A command that passed is folded from the start.",
  tags: ["terminal"],
  status: "experimental",
  frame: { height: 620, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "[data-slot=terminal]" }, { expect: ["#passed [data-slot=terminal-title]", "Finished"] }],
});
