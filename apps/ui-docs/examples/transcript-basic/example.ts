import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Transcript: Follow a player",
  summary: "Words light up as they are said. Press a word to go there.",
  tags: ["transcript", "audio-player", "separator"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx", "src/talk.ts"],
  test: [
    { click: "[data-slot=transcript-word] >> text=ship" },
    { attr: ["[data-slot=waveform-input]", "aria-valuetext", "0:09 of 0:24"] },
    { matches: "[data-word][data-active][role=button]" },
    { key: "ArrowRight" },
    { expect: ["[data-word][role=button]", "it"] },
    { key: "End" },
    { key: "Enter" },
    { expect: ["[data-word][data-active]", "hour."] },
    { click: "[data-slot=audio-player-play-button]" },
    { attr: ["[data-slot=audio-player]", "data-status", "ended"] },
  ],
});
