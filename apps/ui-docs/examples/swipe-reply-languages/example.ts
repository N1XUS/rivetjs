import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SwipeReply: Other Languages",
  summary: "A chat in Hebrew: the pull goes to the left, and a screen reader hears every name in Hebrew.",
  tags: ["swipe-reply", "chat-message", "input"],
  status: "experimental",
  frame: { height: 240 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#chat .chat-message__bubble", -90, 0] },
    { attr: ["[data-reply-quote]", "data-open", ""] },
    { click: "[aria-label='ביטול התשובה']" },
    { press: ["[aria-label='תגובה']", "Enter"] },
    { focused: "[aria-label='לב']" },
  ],
});
