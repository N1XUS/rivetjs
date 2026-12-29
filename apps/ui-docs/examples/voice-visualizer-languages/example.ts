import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "VoiceVisualizer: Bars and Languages",
  summary: "Nine bars close together, and the states in Ukrainian.",
  tags: ["voice-visualizer"],
  status: "experimental",
  frame: { height: 220 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#next" }, { expect: ["[data-slot=voice-visualizer]", "Думає"] }],
});
