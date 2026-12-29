import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Waveform: Custom Tooltip",
  summary: "The bubble names the chapter under the pointer. The second waveform has none.",
  tags: ["waveform"],
  status: "experimental",
  frame: { height: 220 },
  show: ["src/routes/index.tsx"],
  test: [{ hover: "#talk" }, { expect: ["#talk [data-slot=waveform-tip]", "Questions"] }],
});
