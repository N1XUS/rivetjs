import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "BlindControl: Custom view",
  summary: "The window looks at a canvas of the app. A video or the picture of a camera goes there the same way.",
  tags: ["blind-control"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-slot='blind-control-stop']:nth-of-type(1)" },
    { expect: ["[data-slot='blind-control-status']", "Open"] },
    { attr: ["[data-slot='blind-control-view'] canvas", "width", "400"] },
  ],
});
