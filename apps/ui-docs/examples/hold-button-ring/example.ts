import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HoldButton: Ring",
  summary: "Finish a run with sweaty hands: the time to hold runs around the button.",
  tags: ["hold-button", "card", "toggle-button", "animated-number"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#workout .hold-button", 0, 0, { hold: 80 }] },
    { attr: ["#workout .hold-button", "data-state", "hint"] },
    { swipe: ["#workout .hold-button", 0, 0, { hold: 1300 }] },
    { expect: ["#workout-status", "Saved to your week"] },
    { attr: ["#workout .hold-button", "data-state", "done"] },
  ],
});
