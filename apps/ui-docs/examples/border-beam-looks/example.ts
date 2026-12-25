import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "BorderBeam: Looks",
  summary: "The same beam as fine dots, as pixels, as soft light and drawn by your own function.",
  tags: ["border-beam", "card"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#dither .effect__canvas", "data-look", "dither"] },
    { attr: ["#pixel .effect__canvas", "data-look", "pixel"] },
    { matches: "#glow .effect-beam__glow" },
    { attr: ["#own .effect__canvas", "data-look", "custom"] },
  ],
});
