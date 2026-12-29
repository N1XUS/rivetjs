import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ChatConversation: Groups",
  summary: "Messages of one person stand together, with one picture and one line for the time. A pause begins a new group.",
  tags: ["chat-conversation", "chat-message", "message-flight", "swipe-reply"],
  status: "experimental",
  frame: { height: 620 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#m6", "Sent at 18:04"] },
    { fill: ["#text", "Row 14, by the window"] },
    { press: ["#text", "Enter"] },
    { expect: ["#m7", "Row 14, by the window"] },
    { expect: ["#m7", "Sent at 18:04"] },
    { absent: "#m6 [data-slot='chat-message-meta']" },
    { click: "#answer" },
    { expect: ["#m7", "Read"] },
    { click: "#later" },
    { click: "#answer" },
    { expect: ["[data-slot='chat-conversation-time']", "18:24"] },
  ],
});
