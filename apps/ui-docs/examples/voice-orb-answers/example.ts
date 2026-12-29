import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "VoiceOrb: Answers",
  summary: "It listens as a circle, then answers in the shape that fits the news.",
  tags: ["voice-orb", "text-swap", "button", "voice"],
  status: "experimental",
  frame: { height: 600 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#say", "Four messages are waiting"] },
    { click: "#next" },
    { name: ["#orb", "Assistant is listening"] },
    { expect: ["#say", "I got the job!"] },
    { matches: "#orb[data-shape=star]" },
    { expect: ["#say", "That is wonderful. You worked hard for it."] },
    { click: "#next" },
    { matches: "#orb[data-shape=heart]" },
  ],
});
