import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "BorderBeam: Voice",
  summary: "The edge follows a voice. The demo uses a made-up voice, so no microphone opens.",
  tags: ["border-beam", "prompt-input"],
  status: "experimental",
  frame: { height: 320 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#talk" },
    { expect: ["#talk", "Stop listening"] },
    { attr: ["#composer .effect__canvas", "data-look", "dither"] },
    { click: "#talk" },
    { expect: ["#talk", "Start listening"] },
  ],
});
