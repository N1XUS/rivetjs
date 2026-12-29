import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Markdown: Custom styles",
  summary: "Larger serif text on a narrow measure.",
  tags: ["markdown"],
  status: "experimental",
  frame: { height: 340, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "#note .markdown__blockquote" }],
});
