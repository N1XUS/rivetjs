import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PromptInput: Voice Look",
  summary: "Aurora follows the voice while you dictate, BorderBeam runs while the answer is on its way. The two blend.",
  tags: ["prompt-input", "speech-input", "aurora", "border-beam"],
  status: "experimental",
  frame: { height: 320 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#dictation [data-speech-trigger]" },
    { attr: ["#composer .aurora", "data-active", null] },
    { expect: ["#state", "Listening"] },
    { click: "#dictation [data-slot='speech-input-cancel-button']" },
    { fill: ["#message", "Plan a day in Lisbon"] },
    { click: "#send" },
    { expect: ["#state", "Thinking"] },
  ],
});
