import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DotMatrix: Call Card",
  summary: "A call card: the dots follow the other person, and lie down when the call ends.",
  tags: ["dot-matrix", "card", "avatar", "voice"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#call-status", "On the call"] },
    { click: "#mute" },
    { expect: ["#call-status", "You are muted"] },
    { click: "#hang-up" },
    { expect: ["#call-status", "Call ended"] },
    { attr: ["#call .dot-matrix", "data-active", "false"] },
  ],
});
