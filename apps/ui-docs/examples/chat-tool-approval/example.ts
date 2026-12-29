import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ChatTool: Approval",
  summary: "It says what it is about to delete and asks. Yes folds it into a line that counts, no keeps the files.",
  tags: ["chat-tool"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: ".chat-tool[data-state=requires-action] .chat-tool__approval" },
    { click: ".chat-tool__approval-actions button:last-child" },
    { attr: [".chat-tool__trigger", "aria-expanded", "false"] },
    { matches: ".chat-tool[data-state=output-available]" },
    { expect: [".chat-tool__title", "Deleted 214 exports"] },
  ],
});
