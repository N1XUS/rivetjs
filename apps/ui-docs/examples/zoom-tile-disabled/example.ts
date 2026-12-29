import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ZoomTile: Disabled",
  summary: "The picture stays in its place, and its button is off.",
  tags: ["zoom-tile"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "#still [data-zoom-handle]:disabled" }],
});
