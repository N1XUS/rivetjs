import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SwipeBack: One header for both pages",
  summary: "The header stays; its two titles change places with the progress. Swipe from anywhere.",
  tags: ["swipe-back", "avatar"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx", "src/styles.css"],
  test: [
    { click: "#ines" },
    { attr: ["#chats", "data-open", ""] },
    { attr: ["#chats", "data-swiping", null] },
    { swipe: ["#chats [data-slot='swipe-back-page'] li:last-child", 240, 0] },
    { attr: ["#chats", "data-open", null] },
    { attr: ["#chats", "data-swiping", null] },
    { press: ["#ines", "Enter"] },
    { attr: ["#chats", "data-open", ""] },
    { press: ["[aria-label='Back to messages']", "Enter"] },
    { focused: "#ines" },
  ],
});
