import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DoorLock: Tailwind CSS",
  summary: "A card of its own, a smaller button and other colors, from classes on the root.",
  tags: ["door-lock"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "#door.bg-surface" },
    { press: ["#door button", "Enter"] },
    { press: ["#door button", "Enter"] },
    { attr: ["#door", "data-state", "unlocked"] },
  ],
});
