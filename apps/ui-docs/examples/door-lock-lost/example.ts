import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DoorLock: No answer",
  summary: "The first request is lost. The lock says how the door is now and offers another try.",
  tags: ["door-lock", "device"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#door [data-slot='door-lock-hint']", "Tap to lock"] },
    { click: "#door button" },
    { attr: ["#door", "data-face", "unanswered"] },
    { expect: ["#door [data-slot='door-lock-hint']", "The door is still unlocked"] },
    { click: "[data-slot='door-lock-retry']" },
    { attr: ["#door", "data-state", "locked"] },
    { attr: ["#door", "data-face", "ok"] },
  ],
});
