import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ZoomTile: Custom Styles",
  summary: "Other corners, a light page behind, and styles that go along with the ticket.",
  tags: ["zoom-tile"],
  status: "experimental",
  frame: { height: 380 },
  show: ["src/routes/index.tsx"],
  test: [
    { press: ["#seat [data-zoom-handle]", "Enter"] },
    { matches: "[data-zoom-layer].font-mono [data-zoom-content]" },
    { key: "Escape" },
    { absent: "[data-zoom-layer]" },
  ],
});
