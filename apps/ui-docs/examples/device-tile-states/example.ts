import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DeviceTile: States",
  summary: "Off, on, asked, no answer, at work and finished. Words change with the color.",
  tags: ["device-tile"],
  status: "experimental",
  frame: { height: 680 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["[data-slot='device-tile']:nth-child(3)", "data-state", "asked"] },
    { attr: ["[data-slot='device-tile']:nth-child(4)", "data-state", "unanswered"] },
    { expect: ["[data-slot='device-tile']:nth-child(4)", "No answer"] },
  ],
});
