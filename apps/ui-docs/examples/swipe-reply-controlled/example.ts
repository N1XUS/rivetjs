import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SwipeReply: Controlled",
  summary: "The button outside puts the same reaction on the message, and takes it off.",
  tags: ["swipe-reply", "chat-message"],
  status: "experimental",
  frame: { height: 220 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#like" },
    { matches: "#photo [data-reaction-badge='heart']" },
    { expect: ["#like", "Liked"] },
    { press: ["#photo [aria-label='React, now Heart']", "Enter"] },
    { focused: "[data-reaction='heart']" },
    { key: "End" },
    { key: "Enter" },
    { matches: "#photo [data-reaction-badge='party']" },
    { expect: ["#like", "Like"] },
  ],
});
