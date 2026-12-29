import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SpeechInput: Tailwind CSS",
  summary: "Square corners, a tinted bar and a mono clock, by class.",
  tags: ["speech-input"],
  status: "experimental",
  frame: { height: 160 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#dictation [data-slot='speech-input-trigger']" },
    { attr: ["#dictation", "data-status", "recording"] },
    { click: "#dictation [data-slot='speech-input-cancel-button']" },
  ],
});
