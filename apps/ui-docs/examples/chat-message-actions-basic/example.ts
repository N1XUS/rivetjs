import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ChatMessageActions: Usage",
  summary: "Copy the answer, say whether it helped, or ask again: the buttons come back when the new answer is complete.",
  tags: ["chat-message-actions"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[aria-label='Good answer']" },
    { attr: ["[data-slot='chat-message-feedback']", "data-value", "up"] },
    { click: "[aria-label='Answer again']" },
    { attr: ["[data-slot='chat-message']", "data-streaming", "true"] },
  ],
});
