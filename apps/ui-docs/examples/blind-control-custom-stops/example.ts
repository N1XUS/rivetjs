import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "BlindControl: Custom stops",
  summary: "Icons on the buttons, and between them one of the app that stops the motor halfway.",
  tags: ["blind-control"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#down" }, { expect: ["[data-slot='blind-control-status']", "Coming down"] }, { click: "#halt" }, { attr: ["#blind", "data-face", "ok"] }],
});
