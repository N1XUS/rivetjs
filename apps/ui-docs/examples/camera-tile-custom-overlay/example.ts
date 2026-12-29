import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CameraTile: Custom Overlay",
  summary: "A button of the app over the picture. It works like any other, and goes under the cover with the picture.",
  tags: ["camera-tile"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx", "src/garden.ts"],
  test: [
    { click: "#zoom" },
    { attr: ["#zoom", "aria-pressed", "true"] },
    { click: "#yard [data-camera-cover]" },
    { attr: ["#yard", "data-covered", "true"] },
    { attr: ["#yard [data-camera-cover-hides]", "style", "visibility: hidden;"] },
  ],
});
