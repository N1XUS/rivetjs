import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SpeechInput: With MicSelector",
  summary: "Pick the microphone next to the dictation. Both share one device id.",
  tags: ["speech-input", "mic-selector"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#mic [data-slot='mic-selector-trigger']" },
    { click: "[data-slot='mic-selector-popover'] [role='option']:nth-of-type(3)" },
    { expect: ["#picked", "airpods"] },
  ],
});
