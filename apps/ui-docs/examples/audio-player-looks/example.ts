import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AudioPlayer: Colours, Bars and Time",
  summary: "Quiet colours, thin bars, and the time as what is left.",
  tags: ["audio-player"],
  status: "experimental",
  frame: { height: 320 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#quiet [data-slot=audio-player-play-button]" },
    { attr: ["#quiet", "data-status", "playing"] },
    { expect: ["#quiet [data-slot=audio-player-time]", "0:4"] },
  ],
});
