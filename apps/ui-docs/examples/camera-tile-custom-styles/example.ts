import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CameraTile: Tailwind CSS",
  summary: "A wide picture with small corners and square buttons, from classes on the root and on its parts.",
  tags: ["camera-tile"],
  status: "experimental",
  frame: { height: 440 },
  show: ["src/routes/index.tsx", "src/garden.ts"],
  test: [{ matches: "#wide [data-camera-view].rounded-lg" }, { press: ["#wide [data-camera-input]", "PageDown"] }, { attr: ["#wide", "data-away", ""] }],
});
