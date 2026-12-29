import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SwipeReply: Text Selection",
  summary: "With a mouse the address can be marked and copied; the two buttons answer and react. A finger still pulls and holds.",
  tags: ["swipe-reply", "chat-message"],
  status: "experimental",
  frame: { height: 200 },
  show: ["src/routes/index.tsx"],
  test: [{ attr: ["[data-swipe-reply]", "data-selectable", ""] }, { press: ["[aria-label='Reply']", "Enter"] }, { expect: ["#answered", "Answering"] }],
});
