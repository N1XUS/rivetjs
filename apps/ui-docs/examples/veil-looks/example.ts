import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Veil: Looks and Pause",
  summary: "Soft, dotted and pixel fields, and a button that holds the motion.",
  tags: ["veil", "segment", "button"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "#field .veil[data-look=glow]" },
    { click: "#v-dither" },
    { matches: "#field .veil[data-look=dither]" },
    { click: "#v-pixel" },
    { matches: "#field .veil[data-look=pixel]" },
    { click: "#pause" },
    { attr: ["#field .veil", "data-paused", "true"] },
  ],
});
