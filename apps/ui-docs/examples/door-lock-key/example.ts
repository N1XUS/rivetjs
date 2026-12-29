import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DoorLock: Somebody Uses the Key",
  summary: "Turn the key in the door: the lock on the screen follows, and the list says who it was.",
  tags: ["door-lock", "timeline", "device"],
  status: "experimental",
  frame: { height: 460, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#door", "data-state", "locked"] },
    { click: "#key" },
    { attr: ["#door", "data-state", "unlocked"] },
    { expect: ["#log li:first-child", "Unlocked with the key"] },
    { click: "#door button" },
    { attr: ["#door", "data-state", "locked"] },
    { expect: ["#log li:first-child", "Locked from this screen"] },
  ],
});
