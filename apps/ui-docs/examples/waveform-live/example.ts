import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Waveform: Live voice",
  summary: "Every state of a live waveform, with a made-up voice or your microphone.",
  tags: ["waveform", "segment", "button"],
  status: "experimental",
  frame: { height: 240 },
  show: ["src/routes/index.tsx"],
  test: [
    // Needs a bar with a height: in a column the bars once had none.
    { hover: ".waveform__bar" },
    { attr: ["[data-slot=waveform]", "data-state", "listening"] },
    { click: "text=Processing" },
    { attr: ["[data-slot=waveform]", "data-state", "processing"] },
    { name: ["[data-slot=waveform]", "Processing"] },
    { click: "text=Muted" },
    { attr: ["[data-slot=waveform]", "data-state", "muted"] },
  ],
});
