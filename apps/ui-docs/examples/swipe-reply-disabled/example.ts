import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SwipeReply: Disabled",
  summary: "A closed conversation: the reaction can be read, but nothing moves.",
  tags: ["swipe-reply", "chat-message"],
  status: "experimental",
  frame: { height: 200 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#closed .chat-message__bubble", 90, 0] },
    { attr: ["#closed [data-swipe-reply]", "data-swiping", null] },
    { swipe: ["#closed .chat-message__bubble", 0, -8, { hold: 600 }] },
    { absent: "[data-reaction-bar]" },
    { matches: "#closed [data-reaction-badge='thumbs-up']" },
    { matches: "#closed [aria-label='Reply']:disabled" },
  ],
});
