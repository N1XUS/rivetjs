import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AudioPlayer: Podcast card",
  summary: "Title, description, a download and media keys around the player.",
  tags: ["audio-player", "button", "tooltip"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot=audio-player-title]", "Letting go of the big rewrite"] },
    { click: "[data-slot=audio-player-play-button]" },
    { attr: ["[data-slot=audio-player]", "data-status", "playing"] },
    { press: ["[data-slot=waveform-input]", "Space"] },
    { attr: ["[data-slot=audio-player]", "data-status", "paused"] },
    { click: "#save" },
    { name: ["#save", "Remove from saved"] },
  ],
});
