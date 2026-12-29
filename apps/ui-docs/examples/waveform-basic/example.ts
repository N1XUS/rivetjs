import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Waveform: Usage",
  summary: "A recording as bars. Hover for the time, press or drag to set it.",
  tags: ["waveform"],
  status: "experimental",
  frame: { height: 200 },
  show: ["src/routes/index.tsx"],
  test: [
    { hover: "[data-slot=waveform]" },
    { attr: ["[data-slot=waveform]", "data-hovering", "true"] },
    { expect: ["[data-slot=waveform-tip]", "1:09"] },
    { click: "[data-slot=waveform]" },
    { expect: ["#time", "1:09"] },
    { key: "ArrowRight" },
    { expect: ["#time", "1:14"] },
    { key: "Home" },
    { expect: ["#time", "0:00"] },
  ],
});
