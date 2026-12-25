import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Aurora: Listening Composer",
  summary: "The composer shows that it hears you: the light follows the voice while dictation runs.",
  tags: ["aurora", "prompt-input", "voice"],
  status: "experimental",
  frame: { height: 360 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#composer .aurora", "data-active", "false"] },
    { click: "#dictate" },
    { attr: ["#composer .aurora", "data-active", null] },
    { expect: ["#status", "Listening"] },
    { click: "#dictate" },
    { expect: ["#status", "Press the microphone"] },
  ],
});
