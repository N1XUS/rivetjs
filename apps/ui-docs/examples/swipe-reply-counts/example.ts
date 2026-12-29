import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SwipeReply: Several People",
  summary: "Reactions of a group with their numbers. Press one to add yours, press it again to take it back.",
  tags: ["swipe-reply", "chat-message"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#later" },
    { expect: ["[data-reaction-count='party']", "3"] },
    { tap: "[data-reaction-count='heart']" },
    { expect: ["[data-reaction-count='heart']", "5"] },
    { attr: ["[data-reaction-count='heart']", "aria-pressed", "true"] },
    { tap: "#react" },
    { tap: "[data-reaction='laugh']" },
    { expect: ["[data-reaction-count='laugh']", "1"] },
    { expect: ["[data-reaction-count='heart']", "4"] },
    { tap: "[data-reaction-count='laugh']" },
    { absent: "[data-reaction-count='laugh']" },
  ],
});
