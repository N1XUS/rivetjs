import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Waveform: From a file",
  summary: "Pick an audio file: the bars and the length come from the file, which stays in the browser.",
  tags: ["waveform", "button"],
  status: "experimental",
  frame: { height: 220 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#sample" },
    { expect: ["#name", "sample.wav"] },
    { attr: [".waveform__bars", "data-reading", "done"] },
    { attr: ["[data-slot=waveform-input]", "max", "12"] },
    { matches: "[data-slot=waveform]:not([data-disabled])" },
    // Needs a bar with a height: in a column the bars once had none.
    { hover: ".waveform__bar" },
  ],
});
