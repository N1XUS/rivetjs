import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "BorderBeam: Glow",
  summary: "The glow look is CSS alone: the page ships no script for it.",
  tags: ["border-beam", "card"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "#rotate .effect-beam__ring" }, { matches: "#pulse .effect-beam__ring" }, { absent: "canvas" }],
});
