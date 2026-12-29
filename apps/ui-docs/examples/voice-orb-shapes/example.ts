import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "VoiceOrb: Shapes",
  summary: "A circle, two faces, a heart, a star, a warning, a bolt and a check. Each one pours into the next.",
  tags: ["voice-orb", "button", "segment"],
  status: "experimental",
  frame: { height: 620 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "#orb[data-shape=circle] canvas" },
    { click: "#smile" },
    { attr: ["#orb", "data-shape", "smile"] },
    { attr: ["#smile", "aria-pressed", "true"] },
    { name: ["#orb", "Assistant sounds happy"] },
    { click: "#check" },
    { attr: ["#orb", "data-shape", "check"] },
    { attr: ["#smile", "aria-pressed", "false"] },
    { click: "#dither" },
    { matches: "#orb [data-look=dither]" },
  ],
});
