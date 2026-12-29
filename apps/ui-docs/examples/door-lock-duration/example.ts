import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DoorLock: Hold Duration",
  summary: "Hold both: the gate opens after a moment, the safe takes two seconds.",
  tags: ["door-lock"],
  status: "experimental",
  frame: { height: 250 },
  show: ["src/routes/index.tsx"],
  test: [
    { longpress: ["#gate [data-slot='door-lock-button']", 900] },
    { attr: ["#gate", "data-state", "unlocked"] },
    { longpress: ["#safe [data-slot='door-lock-button']", 900] },
    { attr: ["#safe", "data-state", "locked"] },
    { longpress: ["#safe [data-slot='door-lock-button']", 2400] },
    { attr: ["#safe", "data-state", "unlocked"] },
  ],
});
