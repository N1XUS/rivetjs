import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Waveform: Sizes and colours",
  summary: "Three heights, three colours, an optional playhead and tight bars.",
  tags: ["waveform"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [{ press: ["#lg input", "End"] }, { attr: ["#lg input", "aria-valuetext", "1:00 of 1:00"] }, { matches: "#tight.waveform--tight" }],
});
