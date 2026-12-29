import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "GlowLine: Looks",
  summary: "Dots, pixels and a soft line; travelling, pulsing and still.",
  tags: ["glow-line", "card"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "#dither .glow-line[data-look=dither] canvas" },
    { matches: "#pixel .glow-line[data-look=pixel]" },
    { matches: "#glow .glow-line[data-look=glow]" },
  ],
});
