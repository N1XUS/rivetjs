import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "VoiceVisualizer: Usage",
  summary: "Five bars, five states. Every change blends into the next.",
  tags: ["voice-visualizer", "segment"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["[data-slot=voice-visualizer]", "data-state", "listening"] },
    { click: "text=Thinking" },
    { attr: ["[data-slot=voice-visualizer]", "data-state", "thinking"] },
    { expect: ["[data-slot=voice-visualizer-status]", "Thinking"] },
  ],
});
