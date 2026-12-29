import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HoldFan: Disabled",
  summary: "One action is off, and the second photo opens nothing.",
  tags: ["hold-fan"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { press: ["#ready", "Enter"] },
    { focused: "[data-hold-item]:nth-child(1)" },
    { matches: "[data-hold-item]:nth-child(2):disabled" },
    { key: "ArrowRight" },
    { focused: "[data-hold-item]:nth-child(3)" },
    { key: "Escape" },
    { absent: "[data-hold-layer]" },
    { swipe: ["#locked", 0, 0, { hold: 700 }] },
    { absent: "[data-hold-layer]" },
  ],
});
