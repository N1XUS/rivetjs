import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DoorLock: Controlled",
  summary: "The lock, the sentence and the button share one signal.",
  tags: ["door-lock"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#state", "The front door is unlocked"] },
    { click: "#lock" },
    { attr: ["#door", "data-state", "locked"] },
    { expect: ["#state", "The front door is locked"] },
    { press: ["#door button", "Enter"] },
    { press: ["#door button", "Enter"] },
    { attr: ["#door", "data-state", "unlocked"] },
    { expect: ["#state", "The front door is unlocked"] },
  ],
});
