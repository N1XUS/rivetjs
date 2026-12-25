import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ZoomTile: Usage",
  summary: "Two fingers lift a photo off the page and drop it back. A double tap or Enter keeps it big.",
  tags: ["zoom-tile", "avatar"],
  status: "experimental",
  frame: { height: 640 },
  show: ["src/routes/index.tsx"],
  test: [
    { dblclick: "#pines [data-zoom-handle]" },
    { attr: ["#pines [data-zoom-handle]", "aria-expanded", "true"] },
    { key: "Escape" },
    { absent: "[data-zoom-layer]" },
    { press: ["#dunes [data-zoom-handle]", "Enter"] },
    { attr: ["#dunes [data-zoom-handle]", "aria-expanded", "true"] },
    { press: ["#dunes [data-zoom-handle]", "Enter"] },
    { absent: "[data-zoom-layer]" },
    { focused: "#dunes [data-zoom-handle]" },
  ],
});
