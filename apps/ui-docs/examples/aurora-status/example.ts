import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Aurora: Status",
  summary: "Thinking sweeps from side to side. A result tints the light, then lets it fade. The text says the same.",
  tags: ["aurora", "segment"],
  status: "experimental",
  frame: { height: 360 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#say", "Listening"] },
    { click: "#s-thinking" },
    { attr: ["#answer .aurora", "data-status", "thinking"] },
    { expect: ["#say", "Looking up flights"] },
    { click: "#s-error" },
    { attr: ["#answer .aurora", "data-status", "error"] },
    { expect: ["#say", "airline did not answer"] },
  ],
});
