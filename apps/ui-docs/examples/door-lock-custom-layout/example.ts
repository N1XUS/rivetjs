import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DoorLock: Custom layout",
  summary: "The name of the door and the words beside a small button, and a button of the app that locks. Nothing but the hold unlocks.",
  tags: ["door-lock"],
  status: "experimental",
  frame: { height: 240 },
  show: ["src/routes/index.tsx"],
  test: [{ attr: ["#door", "data-state", "unlocked"] }, { click: "#shut" }, { attr: ["#door", "data-state", "locked"] }, { expect: ["#words", "Locked"] }],
});
