import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SpeechInput: Custom Layout",
  summary: "The buttons on the right, the words on the left. The button below starts the same dictation.",
  tags: ["speech-input"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#start" },
    { expect: ["#dictation [data-slot='speech-input-timer']", "0:01"] },
    { click: "#dictation [data-slot='speech-input-confirm-button']" },
    { expect: ["#note", "Water the ferns on Friday"] },
  ],
});
