import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "VoiceOrb: Usage",
  summary: "The orb is a named image of its own. Here it speaks with a simulated voice.",
  tags: ["voice-orb", "voice"],
  status: "experimental",
  frame: { height: 320 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "#orb canvas" }, { name: ["#orb", "Assistant is speaking"] }],
});
