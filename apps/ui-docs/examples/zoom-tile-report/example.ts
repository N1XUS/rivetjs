import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ZoomTile: More when it is near",
  summary: "The chart is alive while it is big: it adds the numbers that would be too small in place.",
  tags: ["zoom-tile", "card"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#readers [data-zoom-content]", "data-near", null] },
    { press: ["#readers [data-zoom-handle]", "Enter"] },
    { attr: ["[data-zoom-layer] [data-zoom-content]", "data-near", ""] },
    { key: "Escape" },
    { attr: ["#readers [data-zoom-content]", "data-near", null] },
  ],
});
