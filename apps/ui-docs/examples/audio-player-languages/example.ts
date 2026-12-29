import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AudioPlayer: Languages",
  summary: "Words by `labels`, the speed in the numbers of the language: 1,25×.",
  tags: ["audio-player"],
  status: "experimental",
  frame: { height: 220 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-slot=audio-player-speed-button]" },
    { expect: ["[data-slot=audio-player-speed-button]", "1,25×"] },
    { name: ["[data-slot=audio-player-speed-button]", "Tempo 1,25"] },
    { name: ["[data-slot=audio-player-play-button]", "Abspielen"] },
  ],
});
