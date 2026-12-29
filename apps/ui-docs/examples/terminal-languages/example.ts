import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Terminal: Languages",
  summary: "Words, numbers and direction of another language. Output stays left to right.",
  tags: ["terminal"],
  status: "experimental",
  frame: { height: 560, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["#de [data-slot=terminal-duration]", "2,8 s"] }],
});
