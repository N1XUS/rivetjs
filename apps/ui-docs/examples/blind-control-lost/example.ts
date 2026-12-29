import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "BlindControl: No answer",
  summary: "The first request is lost: the grip goes back to where the blind is. This motor only says when it has arrived.",
  tags: ["blind-control", "device"],
  status: "experimental",
  frame: { height: 500 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-slot='blind-control-stop']:nth-of-type(1)" },
    { attr: ["#blind", "data-face", "unanswered"] },
    { expect: ["[data-slot='blind-control-status']", "No answer"] },
    { click: "[data-slot='blind-control-retry']" },
    { attr: ["#blind", "data-face", "ok"] },
    { expect: ["[data-slot='blind-control-status']", "Open"] },
  ],
});
