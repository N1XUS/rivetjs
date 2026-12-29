import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "VoiceOrb: Your Own Shape",
  summary: "Draw it by hand, or paste an SVG. The largest closed line becomes the body, the rest its features.",
  tags: ["voice-orb", "textarea", "button"],
  status: "experimental",
  frame: { height: 640 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#orb", "data-shape", "circle"] },
    { click: "#cat" },
    { attr: ["#orb", "data-shape", "custom"] },
    { fill: ["#svg", "M2 12h20"] },
    { attr: ["#orb", "data-shape", "custom"] },
    { click: "#draw" },
    { matches: "#paper" },
    { swipe: ["#paper", 80, 60] },
    { matches: "#paper path[d^=M]" },
    { click: "#draw" },
    { absent: "#paper" },
    { attr: ["#orb", "data-shape", "custom"] },
  ],
});
