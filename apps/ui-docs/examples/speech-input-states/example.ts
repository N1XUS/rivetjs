import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SpeechInput: When It Does Not Work",
  summary: "What people read when the microphone is off, nobody spoke, or the transcriber failed. Try again sends the kept audio once more.",
  tags: ["speech-input"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#denied .speech-input__label", "Microphone access is off"] },
    { expect: ["#quiet .speech-input__label", "No speech detected"] },
    { expect: ["#broken .speech-input__label", "Microphone unavailable"] },
    { click: "#dictation [data-speech-trigger]" },
    { attr: ["#dictation", "data-status", "recording"] },
  ],
});
