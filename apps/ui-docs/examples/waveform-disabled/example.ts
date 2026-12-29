import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Waveform: Disabled",
  summary: "The recording and its position can be seen, not changed.",
  tags: ["waveform"],
  status: "experimental",
  frame: { height: 140 },
  show: ["src/routes/index.tsx"],
  test: [{ attr: ["[data-slot=waveform]", "data-disabled", "true"] }, { matches: "[data-slot=waveform-input]:disabled" }],
});
