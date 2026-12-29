import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Terminal: Controlled",
  summary: "A signal of the app opens and folds the output, and follows a press on the head.",
  tags: ["terminal"],
  status: "experimental",
  frame: { height: 360, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#toggle" }, { matches: "[data-slot=terminal-header][aria-expanded=true]" }, { expect: ["#toggle", "Hide the output"] }],
});
