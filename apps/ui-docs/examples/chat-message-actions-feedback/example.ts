import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ChatMessageActions: Did it help",
  summary: "The answer is a signal of the app. A second press takes it back.",
  tags: ["chat-message-actions"],
  status: "experimental",
  frame: { height: 200 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#row [data-feedback=up]" },
    { expect: ["#said", "Marked as helpful"] },
    { click: "#row [data-feedback=up]" },
    { expect: ["#said", "No answer yet"] },
  ],
});
