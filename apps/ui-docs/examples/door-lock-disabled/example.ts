import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DoorLock: Disabled",
  summary: "Neither lock can be pressed. One line says why, the other lock only how the door is.",
  tags: ["door-lock"],
  status: "experimental",
  frame: { height: 250 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#front button", "disabled", ""] },
    { name: ["#front button", "Front door: Locked"] },
    { expect: ["#front [data-slot='door-lock-hint']", "No key for this door"] },
    { name: ["#garage button", "Garage: Unlocked"] },
  ],
});
