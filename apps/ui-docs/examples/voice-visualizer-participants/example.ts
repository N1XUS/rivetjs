import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "VoiceVisualizer: Call participants",
  summary: "Who speaks in a call: small bars next to every person.",
  tags: ["voice-visualizer", "avatar", "card", "button"],
  status: "experimental",
  frame: { height: 360 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#maya [data-slot=voice-visualizer]", "data-state", "speaking"] },
    { click: "#pass" },
    { attr: ["#maya [data-slot=voice-visualizer]", "data-state", "idle"] },
    { attr: ["#tom [data-slot=voice-visualizer]", "data-state", "speaking"] },
    { expect: ["#now", "Tom Keller is speaking"] },
  ],
});
