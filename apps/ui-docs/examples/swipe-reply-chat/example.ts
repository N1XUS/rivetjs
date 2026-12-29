import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SwipeReply: Chat",
  summary: "A conversation with ChatMessage and PromptInput. The answer carries the message it belongs to.",
  tags: ["swipe-reply", "chat-conversation", "chat-message", "prompt-input"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#m3 .chat-message__bubble", 90, 0] },
    { expect: ["[data-slot='swipe-reply-quote']", "I can bring the big pot"] },
    { focused: "#chat-text" },
    { fill: ["#chat-text", "Yes please, and a ladle"] },
    { press: ["#chat-text", "Enter"] },
    { expect: ["#m5", "Yes please, and a ladle"] },
    { expect: ["#m5", "I can bring the big pot"] },
    { attr: ["[data-slot='swipe-reply-quote']", "data-open", null] },
    { swipe: ["#m5 .chat-message__bubble", 90, 0] },
    { expect: ["[data-slot='swipe-reply-quote']", "You"] },
  ],
});
