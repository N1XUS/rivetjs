import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "VoiceOrb: Pause, Speed and Names",
  summary: "Hold the motion, or slow it down. The name says the state in German.",
  tags: ["voice-orb"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-slot=switch-content] >> text=Hold still" },
    { attr: ["#orb", "data-paused", "true"] },
    { attr: ["#orb", "aria-label", "Mila spricht"] },
  ],
});
