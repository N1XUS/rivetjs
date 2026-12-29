import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ContextMeter: Usage",
  summary: "What takes the room, a file taken out, and a cleanup that gives room back.",
  tags: ["context-meter", "progress-circle", "popover"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: [".context-meter__percent", "62%"] },
    { click: ".context-meter__trigger" },
    { expect: [".context-meter__used", "124K of 200K"] },
    { click: "button.context-meter__row" },
    { click: '[aria-label="Take out house-rules.pdf"]' },
    { expect: [".context-meter__percent", "52%"] },
    { click: ".context-meter__cleanup" },
    { expect: [".context-meter__percent", "40%"] },
  ],
});
