import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CameraTile: Usage",
  summary: "Drag over the picture or the track to look back. It stops at what moved. Hold the button to talk.",
  tags: ["camera-tile", "camera", "video", "timeline"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx", "src/garden.ts"],
  test: [
    { attr: ["#garden", "data-away", null] },
    { swipe: ["#garden [data-camera-view]", -60, 0, { hold: 60 }] },
    { attr: ["#garden", "data-away", ""] },
    { press: ["#garden input", "PageDown"] },
    { attr: ["#garden [data-camera-caption]", "data-shown", ""] },
    { press: ["#garden input", "Escape"] },
    { attr: ["#garden", "data-away", null] },
    { click: "#garden [data-camera-cover]" },
    { attr: ["#garden", "data-covered", "asked"] },
    { attr: ["#garden", "data-covered", "true"] },
    { expect: ["#garden [data-camera-lid]", "Covered since 3:10"] },
    { click: "#garden [data-camera-cover]" },
    { attr: ["#garden", "data-covered", null] },
    { longpress: ["#garden [data-camera-talk]", 500] },
    { expect: ["#garden [data-camera-talk]", "Hold to talk"] },
  ],
});
