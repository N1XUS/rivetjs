import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Waveform: Markers",
  summary: "Comments on the track. A press on one opens it, a press beside it moves the position.",
  tags: ["waveform"],
  status: "experimental",
  frame: { height: 240 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#c2" }, { expect: ["#comment", "Cut this pause"] }, { attr: ["[data-slot=waveform-input]", "aria-valuetext", "0:00 of 2:18"] }],
});
