import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SwipeReply: Custom Quote",
  summary: "Answer the photo: its picture stands in the box above the field. The words stay while the box closes.",
  tags: ["swipe-reply", "chat-message", "input"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { press: ["[aria-label='Reply']", "Enter"] },
    { attr: ["[data-reply-quote]", "data-open", ""] },
    { matches: "[data-reply-quote] img" },
    { click: "[aria-label='Cancel reply']" },
    { attr: ["[data-reply-quote]", "data-open", null] },
    { focused: "input" },
  ],
});
