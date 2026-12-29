import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SpeechInput: Shortcut and Events",
  summary: "Press Alt+D, or the button. The line below says what the page hears.",
  tags: ["speech-input"],
  status: "experimental",
  frame: { height: 240 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#dictation [data-slot='speech-input-trigger']" },
    { expect: ["#log", "recording"] },
    { click: "#dictation [data-slot='speech-input-cancel-button']" },
    { expect: ["#log", "Thrown away"] },
  ],
});
