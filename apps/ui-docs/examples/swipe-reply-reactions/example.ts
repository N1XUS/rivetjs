import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SwipeReply: Own reactions",
  summary: "Three reactions with a meaning. The line under the message counts the answers.",
  tags: ["swipe-reply", "chat-message", "animated-number"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#lunch .chat-message__bubble", 0, -8, { hold: 600 }] },
    { matches: "#lunch [data-slot='swipe-reply-bar']" },
    { tap: "[data-reaction='in']" },
    { matches: "#lunch [data-reaction-badge='in']" },
    { expect: ["#lunch-count", "5"] },
    { press: ["#lunch [data-slot='swipe-reply-react-button']", "Enter"] },
    { focused: "[data-reaction='in']" },
    { key: "End" },
    { key: "Enter" },
    { matches: "#lunch [data-reaction-badge='out']" },
    { expect: ["#lunch-count", "4"] },
    { press: ["#lunch [data-slot='swipe-reply-react-button']", "Enter"] },
    { key: "Escape" },
    { absent: "#lunch [data-slot='swipe-reply-bar']" },
  ],
});
