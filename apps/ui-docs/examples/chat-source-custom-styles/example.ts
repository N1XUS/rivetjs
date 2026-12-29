import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ChatSource: Custom styles",
  summary: "Sources as underlined words with square icons.",
  tags: ["chat-source"],
  status: "experimental",
  frame: { height: 200 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "#text .chat-source" }],
});
