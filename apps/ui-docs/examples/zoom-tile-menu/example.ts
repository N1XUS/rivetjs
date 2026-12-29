import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ZoomTile: Look closer",
  summary: "Small photos in a list of things to buy. The page still scrolls with one finger.",
  tags: ["zoom-tile", "button"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { dblclick: "#mug [data-zoom-handle]" },
    { attr: ["#mug", "data-zoomed", ""] },
    { click: "[data-zoom-backdrop]" },
    { attr: ["#mug", "data-zoomed", null] },
    { press: ["#lamp [data-zoom-handle]", "Enter"] },
    { key: "Tab" },
    { attr: ["#lamp", "data-zoomed", null] },
  ],
});
