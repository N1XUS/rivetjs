import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AudioPlayer: Usage",
  summary: "A recording with its waveform, time, speed and mute.",
  tags: ["audio-player"],
  status: "experimental",
  frame: { height: 220 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["[data-slot=audio-player]", "data-status", "idle"] },
    { expect: ["[data-slot=audio-player-time]", "0:00 / 0:48"] },
    { click: "[data-slot=audio-player-play-button]" },
    { attr: ["[data-slot=audio-player]", "data-status", "playing"] },
    { name: ["[data-slot=audio-player-play-button]", "Pause"] },
    { press: ["[data-slot=waveform-input]", "End"] },
    { attr: ["[data-slot=audio-player]", "data-status", "ended"] },
    { press: ["[data-slot=waveform-input]", "Home"] },
    { press: ["[data-slot=waveform-input]", "PageUp"] },
    { attr: ["[data-slot=waveform-input]", "aria-valuetext", "0:04 of 0:48"] },
    { click: "[data-slot=audio-player-speed-button]" },
    { name: ["[data-slot=audio-player-speed-button]", "1.25"] },
    { press: ["[data-slot=waveform-input]", "m"] },
    { name: ["[data-slot=audio-player-volume-button]", "Unmute"] },
  ],
});
