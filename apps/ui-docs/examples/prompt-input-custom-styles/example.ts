import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PromptInput: Custom styles",
  summary: "Square corners, a border and a larger text.",
  tags: ["prompt-input"],
  status: "experimental",
  frame: { height: 240 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "#ask .prompt-input__send" }],
});
