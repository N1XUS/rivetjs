import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Transcript: Long recording",
  summary: "A limited height: the transcript scrolls itself, until you read elsewhere.",
  tags: ["transcript", "audio-player"],
  status: "experimental",
  frame: { height: 440 },
  show: ["src/routes/index.tsx"],
  test: [
    { press: ["[data-slot=waveform-input]", "End"] },
    { matches: "[data-word][data-active]" },
    { press: ["[data-slot=waveform-input]", "Home"] },
    { press: ["[data-slot=waveform-input]", "ArrowRight"] },
    { expect: ["[data-word][data-active]", "halfway"] },
  ],
});
