import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CameraTile: Custom Picture",
  summary: "A player in a wrapper of its own, with a slider for its brightness. The slider keeps its finger and its keys.",
  tags: ["camera-tile"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx", "src/garden.ts"],
  test: [
    { press: ["#light", "ArrowRight"] },
    { attr: ["#light", "aria-valuetext", "Brightness 110 %"] },
    { press: ["#path [data-camera-input]", "PageDown"] },
    { attr: ["#path", "data-away", ""] },
    { attr: ["#light", "aria-valuetext", "Brightness 110 %"] },
  ],
});
