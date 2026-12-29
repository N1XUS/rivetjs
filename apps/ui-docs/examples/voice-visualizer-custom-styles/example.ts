import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "VoiceVisualizer: Tailwind CSS",
  summary: "Height, bar and gap by variable.",
  tags: ["voice-visualizer"],
  status: "experimental",
  frame: { height: 180 },
  show: ["src/routes/index.tsx"],
  test: [{ attr: ["[data-slot=voice-visualizer]", "data-state", "speaking"] }],
});
