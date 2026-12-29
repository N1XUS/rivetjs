import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ZoomTile: Custom Overlay",
  summary: "A caption, a download and a close button over the big picture.",
  tags: ["zoom-tile"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { press: ["#dunes [data-zoom-handle]", "Enter"] },
    { expect: ["[data-zoom-layer] [data-zoom-overlay]", "Råbjerg Mile"] },
    { click: "[data-zoom-layer] button[aria-label='Close the picture']" },
    { absent: "[data-zoom-layer]" },
    { focused: "#dunes [data-zoom-handle]" },
  ],
});
