import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AudioPlayer: Controlled",
  summary: "Mute and speed live in the app, and the line under the player follows the time.",
  tags: ["audio-player"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#fast" },
    { expect: ["[data-slot=audio-player-speed-button]", "2×"] },
    { click: "#mute" },
    { attr: ["[data-slot=audio-player]", "data-muted", "true"] },
    { press: ["[data-slot=waveform-input]", "PageUp"] },
    { expect: ["#chapter", "0:04"] },
  ],
});
