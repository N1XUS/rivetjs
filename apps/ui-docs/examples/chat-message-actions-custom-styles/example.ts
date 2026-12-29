import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ChatMessageActions: Custom styles",
  summary: "One bordered pill around all actions.",
  tags: ["chat-message-actions"],
  status: "experimental",
  frame: { height: 160 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#row [data-feedback=down]" }, { matches: "#row [data-feedback=down][aria-pressed=true]" }],
});
