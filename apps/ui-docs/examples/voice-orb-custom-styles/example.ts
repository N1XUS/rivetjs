import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "VoiceOrb: Tailwind CSS",
  summary: "A size for each width of the page, own colours, a ring around it.",
  tags: ["voice-orb"],
  status: "experimental",
  frame: { height: 320 },
  show: ["src/routes/index.tsx"],
  test: [{ attr: ["#orb", "data-state", "listening"] }],
});
