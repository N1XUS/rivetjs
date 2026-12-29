import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HoldMenu: Links and Buttons Inside",
  summary: "A message with a link in it. Tap the link to follow it, hold the message for its actions, or use the three dots.",
  tags: ["hold-menu", "chat-message"],
  status: "experimental",
  frame: { height: 320 },
  show: ["src/routes/index.tsx"],
  test: [
    { tap: "#route" },
    { expect: ["#said", "Opening the map"] },
    { absent: "[data-hold-layer]" },
    { swipe: ["#route", 0, 0, { hold: 700 }] },
    { matches: "[data-hold-layer][data-open]" },
    { tap: "[role='menuitem']:has-text('Copy')" },
    { expect: ["#said", "Copied"] },
    { absent: "[data-hold-layer]" },
    { press: ["[aria-label='Actions for the message']", "Enter"] },
    { focused: "[role='menuitem']" },
    { key: "Escape" },
    { focused: "[aria-label='Actions for the message']" },
  ],
});
