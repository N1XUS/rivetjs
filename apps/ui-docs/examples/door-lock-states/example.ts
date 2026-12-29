import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DoorLock: States",
  summary: "Locked, asked to unlock, unlocked, and a lock that did not answer.",
  tags: ["door-lock"],
  status: "experimental",
  frame: { height: 540 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#locked", "data-state", "locked"] },
    { attr: ["#unlocking", "data-state", "unlocking"] },
    { attr: ["#unlocking", "data-face", "asked"] },
    { attr: ["#unlocked", "data-state", "unlocked"] },
    { attr: ["#lost", "data-face", "unanswered"] },
    { expect: ["#lost [data-slot='door-lock-hint']", "The door is still unlocked"] },
  ],
});
