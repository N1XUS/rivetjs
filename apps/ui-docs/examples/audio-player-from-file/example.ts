import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AudioPlayer: Only a file",
  summary: "No stored peaks and no length: the player reads both from the file, and the bars grow out of a flat line.",
  tags: ["audio-player"],
  status: "experimental",
  frame: { height: 220 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: [".waveform__bars", "data-reading", "done"] },
    { absent: "[data-slot=waveform-input][max='1']" },
    { click: "[data-slot=audio-player-play-button]" },
    { attr: ["[data-slot=audio-player]", "data-status", "playing"] },
  ],
});
