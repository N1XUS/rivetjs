import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "VoiceVisualizer: Sizes and colours",
  summary: "Three sizes, three colours and a disabled one.",
  tags: ["voice-visualizer"],
  status: "experimental",
  frame: { height: 200 },
  show: ["src/routes/index.tsx"],
  test: [{ attr: ["#off", "data-disabled", "true"] }, { matches: "#large [data-slot=voice-visualizer-bars]" }],
});
