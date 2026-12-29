import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AudioPlayer: Disabled",
  summary: "The whole player, or single parts: here the speed is fixed.",
  tags: ["audio-player"],
  status: "experimental",
  frame: { height: 320 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#fixed [data-slot=audio-player-play-button]" },
    { attr: ["#fixed", "data-status", "playing"] },
    { matches: "#fixed [data-slot=audio-player-speed-button]:disabled" },
    { matches: "#off [data-slot=audio-player-play-button]:disabled" },
  ],
});
