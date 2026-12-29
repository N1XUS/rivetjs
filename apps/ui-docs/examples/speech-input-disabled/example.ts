import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SpeechInput: Disabled",
  summary: "The button says that dictation exists, but cannot be pressed.",
  tags: ["speech-input"],
  status: "experimental",
  frame: { height: 160 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#off", "data-status", "idle"] },
    { matches: "#off [data-slot='speech-input-trigger']:disabled" },
    { matches: "#off-composer [data-slot='speech-input-trigger']:disabled" },
  ],
});
