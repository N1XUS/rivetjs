import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AudioPlayer: Custom Icons and Time",
  summary: "A function child gets the player. The name of the button and its press stay ours.",
  tags: ["audio-player"],
  status: "experimental",
  frame: { height: 240 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-slot=audio-player-play-button]" },
    { attr: ["[data-slot=audio-player]", "data-status", "playing"] },
    { name: ["[data-slot=audio-player-play-button]", "Pause"] },
    { expect: ["[data-slot=audio-player-time]", "of 0:48"] },
  ],
});
