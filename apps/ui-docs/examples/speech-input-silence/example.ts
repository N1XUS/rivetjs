import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SpeechInput: Stop on Silence",
  summary: "Stops by itself after a pause, with a countdown over the last three seconds.",
  tags: ["speech-input"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#dictation [data-speech-trigger]" },
    { attr: ["#dictation", "data-status", "recording"] },
    { expect: ["#dictation .speech-input__timer", "Stopping in"] },
    { expect: ["#dictation .speech-input__label", "Two flat whites"] },
  ],
});
