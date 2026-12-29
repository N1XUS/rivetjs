import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "GlowLine: Usage",
  summary: "Put GlowLine inside any box. A light travels along its bottom edge.",
  tags: ["glow-line", "card"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "#backup .glow-line canvas" }, { attr: ["#backup .glow-line", "data-motion", "rotate"] }],
});
