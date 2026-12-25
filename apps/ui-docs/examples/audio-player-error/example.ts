import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AudioPlayer: Error and retry",
  summary: "A file that does not load the first time, in both variants.",
  tags: ["audio-player"],
  status: "experimental",
  frame: { height: 320 },
  show: ["src/routes/index.tsx"],
  test: [
    { press: ["#card [data-slot=audio-player-play-button]", "Enter"] },
    { expect: ["#card [role=alert]", "Audio unavailable"] },
    { focused: "#card [data-slot=audio-player-retry-button]" },
    { press: ["#card [data-slot=audio-player-retry-button]", "Enter"] },
    { attr: ["#card", "data-status", "playing"] },
    { focused: "#card [data-slot=audio-player-play-button]" },
    { expect: ["#pill [role=alert]", "Audio unavailable"] },
    { click: "#pill [data-slot=audio-player-retry-button]" },
    { attr: ["#pill", "data-status", "playing"] },
  ],
});
