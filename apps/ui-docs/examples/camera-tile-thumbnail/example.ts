import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CameraTile: Thumbnail",
  summary: "While you look back, a small picture of that hour goes with the needle.",
  tags: ["camera-tile"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx", "src/garden.ts"],
  test: [{ press: ["#pond [data-camera-input]", "PageDown"] }, { expect: ["#pond [data-camera-thumbnail]", "1:52"] }],
});
