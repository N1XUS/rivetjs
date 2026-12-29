import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SwipeActions: Inbox with undo",
  summary: "A long swipe archives a message, the rows below close the gap, and a toast brings it back.",
  tags: ["swipe-actions", "avatar", "toast"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#mail-nora .swipe-actions__content", -300, 0] },
    { absent: "#mail-nora" },
    { expect: ["#mail-count", "3 messages"] },
    { expect: ["[data-slot='toast-region']", "Archived"] },
    { click: "[data-slot='toast-region'] button:has-text('Undo')" },
    { expect: ["#mail-nora", "Nora Berg"] },
    { expect: ["#mail-count", "4 messages"] },
    { press: ["[aria-label='Mark Tom Hale as read']", "Enter"] },
    { absent: "#mail-tom [data-unread]" },
  ],
});
