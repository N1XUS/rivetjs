import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "VoiceOrb: Looks and Sizes",
  summary: "Soft, pixel and dotted orbs in three sizes and palettes.",
  tags: ["voice-orb"],
  status: "experimental",
  frame: { height: 320 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "#o-glow [data-look=glow] canvas" }, { matches: "#o-pixel [data-look=pixel]" }, { name: ["#o-small", "Support agent is listening"] }],
});
