import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "VoiceOrb: States",
  summary: "Every state melts into the next one, also when you switch in the middle of a change.",
  tags: ["voice-orb", "segment"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { name: ["#orb", "Assistant is listening"] },
    { click: "#o-thinking" },
    { name: ["#orb", "Assistant is thinking"] },
    { attr: ["#orb", "data-state", "thinking"] },
    { click: "#o-ended" },
    { name: ["#orb", "Call ended"] },
  ],
});
