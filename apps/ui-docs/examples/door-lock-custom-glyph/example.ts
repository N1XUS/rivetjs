import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DoorLock: Custom sign",
  summary: "A garage door in place of the padlock. It nods when the door changes and turns green while it is open, as ours does.",
  tags: ["door-lock"],
  status: "experimental",
  frame: { height: 320 },
  show: ["src/routes/index.tsx"],
  test: [{ press: ["#garage button", "Enter"] }, { press: ["#garage button", "Enter"] }, { attr: ["#garage", "data-state", "unlocked"] }],
});
