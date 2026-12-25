import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DeviceTile: Group",
  summary: "One press switches, a press on the tile opens it. The air cleaner does not answer the first time.",
  tags: ["device-tile", "device", "switch"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#fan [role='switch']" },
    { attr: ["#fan", "data-state", "asked"] },
    { attr: ["#fan", "data-state", "unanswered"] },
    { expect: ["#fan", "No answer"] },
    { click: "#fan [role='switch']" },
    { attr: ["#fan", "data-state", "on"] },
    { click: "#coffee [data-device-expand]" },
    { attr: ["#coffee [data-device-expand]", "aria-expanded", "true"] },
    { focused: "#coffee [data-device-close]" },
    { click: "#coffee [data-slot='device-tile-timer'] button:nth-child(2)" },
    { expect: ["#coffee", "Switches off at 15:40"] },
    { press: ["#coffee [data-device-close]", "Escape"] },
    { focused: "#coffee [data-device-expand]" },
  ],
});
