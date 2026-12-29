import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SwipeReply: Custom Bar and Buttons",
  summary: "Hold the message for a wide Save button after the reactions. A mouse finds Copy beside Reply.",
  tags: ["swipe-reply", "chat-message"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#recipe .chat-message__bubble", 0, -8, { hold: 600 }] },
    { tap: "[data-reaction-more]" },
    { expect: ["#kept", "Saved"] },
    { absent: "[data-reaction-bar]" },
    { press: ["[aria-label='Copy']", "Enter"] },
    { expect: ["#kept", "Copied"] },
  ],
});
