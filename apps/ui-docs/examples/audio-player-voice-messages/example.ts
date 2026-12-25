import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AudioPlayer: Voice messages",
  summary: "Compact players inside chat bubbles. One plays at a time.",
  tags: ["audio-player", "chat-message"],
  status: "experimental",
  frame: { height: 360 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#first [data-slot=audio-player-play-button]" },
    { attr: ["#first", "data-status", "playing"] },
    { click: "#second [data-slot=audio-player-play-button]" },
    { attr: ["#second", "data-status", "playing"] },
    { attr: ["#first", "data-status", "paused"] },
    { press: ["#second [data-slot=waveform-input]", "End"] },
    { attr: ["#second", "data-status", "ended"] },
    { expect: ["#second [data-slot=audio-player-time]", "0:00"] },
  ],
});
