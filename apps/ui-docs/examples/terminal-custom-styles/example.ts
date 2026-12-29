import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Terminal: Custom Styles",
  summary: "Square corners, a dark window with larger letters, and no shadow.",
  tags: ["terminal"],
  status: "experimental",
  frame: { height: 340, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "[data-slot=terminal-output]" }],
});
