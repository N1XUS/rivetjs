import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SpeechInput: Custom Label and Icon",
  summary: "The label counts the seconds left, the button at rest shows a pen. Every other step keeps our words and icons.",
  tags: ["speech-input"],
  status: "experimental",
  frame: { height: 200 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#dictation [data-slot='speech-input-trigger']" },
    { attr: ["#dictation", "data-status", "recording"] },
    { expect: ["#dictation [data-slot='speech-input-label']", "left"] },
    { click: "#dictation [data-slot='speech-input-cancel-button']" },
    { attr: ["#dictation", "data-status", "idle"] },
  ],
});
