import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AudioPlayer: Custom Layout",
  summary: "Fifteen seconds back and forward. `Extra` makes room in the card and in the pill.",
  tags: ["audio-player"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#card [aria-label='15 seconds forward']" },
    { attr: ["#card [data-slot=waveform-input]", "aria-valuetext", "0:15 of 0:48"] },
    { click: "#card [aria-label='15 seconds back']" },
    { attr: ["#card [data-slot=waveform-input]", "aria-valuetext", "0:00 of 0:48"] },
  ],
});
