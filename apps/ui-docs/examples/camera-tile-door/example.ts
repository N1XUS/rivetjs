import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CameraTile: At the front door",
  summary: "The camera with the lock below it. Look who rang, talk, then hold the lock to open.",
  tags: ["camera-tile", "door-lock"],
  status: "experimental",
  frame: { height: 640 },
  show: ["src/routes/index.tsx"],
  test: [
    { press: ["#porch input", "PageDown"] },
    { expect: ["#porch [data-camera-caption]", "The bell rang"] },
    { press: ["#porch input", "End"] },
    { attr: ["#porch", "data-away", null] },
    { matches: "#lock" },
  ],
});
