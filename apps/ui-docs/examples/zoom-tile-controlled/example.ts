import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ZoomTile: Controlled",
  summary: "A button of the page makes the picture big, and the page knows about it.",
  tags: ["zoom-tile", "button"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#pines-open" },
    { matches: "[data-zoom-layer][data-open]" },
    { key: "Escape" },
    { absent: "[data-zoom-layer]" },
    { expect: ["#pines-status", "Seen once"] },
  ],
});
