import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SpeechInput: In a Composer",
  summary: "The mic button sits in the toolbar, takes the free width while it records and puts the text into the field.",
  tags: ["speech-input", "prompt-input"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [
    { fill: ["#message", "Hello,"] },
    { click: "#dictation [data-speech-trigger]" },
    { attr: ["#dictation", "data-status", "recording"] },
    { attr: ["#dictation", "data-active", "true"] },
    { click: "#dictation [data-slot='speech-input-cancel-button']" },
    { attr: ["#dictation", "data-status", "idle"] },
  ],
});
