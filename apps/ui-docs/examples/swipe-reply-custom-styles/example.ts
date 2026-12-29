import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SwipeReply: Tailwind CSS",
  summary: "Square corners and thin lines on the bar, the reaction and the quote.",
  tags: ["swipe-reply", "chat-message", "input"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "[data-reaction-badge='heart'].size-6" },
    { press: ["[aria-label='React, now Heart']", "Enter"] },
    { matches: "[data-reaction-bar].rounded-lg" },
    { key: "Escape" },
    { press: ["[aria-label='Reply']", "Enter"] },
    { attr: ["[data-reply-quote]", "data-open", ""] },
  ],
});
