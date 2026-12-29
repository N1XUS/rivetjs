import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SpeechInput: Voice message",
  summary: "Records your microphone and sends the recording itself, as a player in a chat bubble.",
  tags: ["speech-input", "audio-player", "chat-message"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx"],
  test: [
    { name: ["#record [data-speech-trigger]", "Record a voice message"] },
    { expect: ["#record .speech-input__label", "Press the mic and say something"] },
    { expect: ["#messages", "send me a voice message"] },
  ],
});
