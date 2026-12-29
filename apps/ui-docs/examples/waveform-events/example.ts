import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Waveform: Events and Languages",
  summary: "`onChange` runs while you drag, `onChangeEnd` once when you let go. The slider speaks German.",
  tags: ["waveform"],
  status: "experimental",
  frame: { height: 200 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-slot=waveform]" },
    { expect: ["#moved", "1:09"] },
    { expect: ["#saved", "1:09"] },
    { attr: ["[data-slot=waveform-input]", "aria-valuetext", "1:09 von 2:18"] },
  ],
});
