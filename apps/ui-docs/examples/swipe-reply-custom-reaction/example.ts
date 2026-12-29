import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SwipeReply: Custom Reaction",
  summary: "Your own pictures. Hold the message, the one on it has a line under it in the bar.",
  tags: ["swipe-reply", "chat-message"],
  status: "experimental",
  frame: { height: 220 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "[data-reaction-badge='cat'] img" },
    { swipe: ["#news .chat-message__bubble", 0, -8, { hold: 600 }] },
    { attr: ["[data-reaction='cat'] .bg-accent", "data-on", ""] },
    { tap: "[data-reaction='compass']" },
    { matches: "[data-reaction-badge='compass'] img" },
  ],
});
