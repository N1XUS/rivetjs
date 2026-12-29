import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SpeechInput: Hold to Talk",
  summary: "Records while the button, Space or Enter is down. Letting go anywhere sends, a tap sends nothing.",
  tags: ["speech-input"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#dictation", "data-mode", "hold"] },
    { name: ["#dictation [data-speech-trigger]", "Dictate"] },
    { expect: ["#dictation .speech-input__label", "Hold the mic and speak"] },
  ],
});
