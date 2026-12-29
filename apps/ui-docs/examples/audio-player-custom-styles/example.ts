import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AudioPlayer: Tailwind CSS",
  summary: "Radius, inset and button size by variable, the rest by class.",
  tags: ["audio-player"],
  status: "experimental",
  frame: { height: 240 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "[data-slot=audio-player-play-button]" }, { attr: ["[data-slot=audio-player]", "data-status", "playing"] }],
});
