import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DoorLock: Good Night",
  summary: "One press turns off the lights and locks the door. Then unlock it: the scene is off again.",
  tags: ["door-lock", "scene-button", "cell-switch", "device"],
  status: "experimental",
  frame: { height: 530 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#door", "data-state", "unlocked"] },
    { click: "#night" },
    { attr: ["#door", "data-state", "locked"] },
    { expect: ["#status [role='status']", "Good night is on"] },
    { attr: ["#night", "aria-pressed", "true"] },
    { press: ["#door button", "Enter"] },
    { press: ["#door button", "Enter"] },
    { attr: ["#door", "data-state", "unlocked"] },
    { attr: ["#night", "aria-pressed", "false"] },
    { expect: ["#status [role='status']", "Changed by hand"] },
  ],
});
