import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "LightPad: Custom Modes",
  summary: "Two kinds of light with icons. The third is left out, not switched off.",
  tags: ["light-pad"],
  status: "experimental",
  frame: { height: 620 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#strip", "data-kind", "white"] },
    { click: "#strip [role='radio']:has-text('Color')" },
    { attr: ["#strip", "data-kind", "color"] },
    { absent: "#strip [role='radio']:nth-of-type(3)" },
  ],
});
