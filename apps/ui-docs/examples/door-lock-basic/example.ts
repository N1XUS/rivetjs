import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DoorLock: Usage",
  summary: "Hold to unlock. The shackle lifts when the lock has answered, then the ring counts down and the door locks itself.",
  tags: ["door-lock", "device"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#door [data-slot='door-lock-hint']", "Hold to unlock"] },
    { press: ["#door button", "Enter"] },
    { expect: ["#door [data-slot='door-lock-hint']", "Press again to unlock"] },
    { attr: ["#door", "data-state", "locked"] },
    { press: ["#door button", "Enter"] },
    { attr: ["#door", "data-state", "unlocking"] },
    { attr: ["#door", "data-state", "unlocked"] },
    { expect: ["#door [data-slot='door-lock-hint']", "Locks itself in"] },
    { click: "#door button" },
    { attr: ["#door", "data-state", "locking"] },
    { attr: ["#door", "data-state", "locked"] },
  ],
});
