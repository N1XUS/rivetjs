import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SpeechInput: Basic",
  summary: "Press, speak, press again: the text shows up. A demo voice speaks until you choose your own microphone.",
  tags: ["speech-input"],
  status: "experimental",
  frame: { height: 280 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#source", "Demo voice"] },
    { click: "#dictation [data-speech-trigger]" },
    { attr: ["#dictation", "data-status", "recording"] },
    { click: "#dictation [data-slot='speech-input-cancel-button']" },
    { attr: ["#dictation", "data-status", "idle"] },
  ],
});
