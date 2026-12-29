import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DoorLock: Locks Itself",
  summary: "The ring runs down while the door is open. At the end the door locks.",
  tags: ["door-lock"],
  status: "experimental",
  frame: { height: 320 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#door [data-slot='door-lock-hint']", "in 8 s"] },
    { expect: ["#door [data-slot='door-lock-hint']", "in 4 s"] },
    { attr: ["#door", "data-state", "locked"] },
  ],
});
