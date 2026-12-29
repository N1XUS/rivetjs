import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "VoiceOrb: Call",
  summary: "A voice call page: the orb, the state in text, and a footer of buttons.",
  tags: ["voice-orb", "button", "voice"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#say", "Ready when you are"] },
    { click: "#start" },
    { name: ["#orb", "Assistant is listening"] },
    { click: "#mic" },
    { expect: ["#say", "You are muted"] },
    { click: "#end" },
    { expect: ["#say", "Call ended"] },
  ],
});
