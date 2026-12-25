import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "StoryViewer: Usage",
  summary: "Opens out of the face you press. Tap for the next, rest a finger to stay, pull down to put it back.",
  tags: ["story-viewer"],
  status: "experimental",
  frame: { height: 640 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-story-trigger=noor]" },
    { expect: ["[data-slot=story-viewer-caption]", "Too cold to swim"] },
    { key: "ArrowRight" },
    { expect: ["[data-slot=story-viewer-caption]", "Fog until noon"] },
    { click: "[data-slot=story-viewer-pause]" },
    { attr: ["[data-slot=story-viewer-pause]", "aria-label", "Go on"] },
    { swipe: ["[data-story-frame]", 0, 260] },
    { absent: "[data-story-viewer]" },
    { attr: ["[data-story-trigger=noor]", "data-seen", ""] },
    { focused: "[data-story-trigger=noor]" },
    { press: ["[data-story-trigger=mia]", "Enter"] },
    { swipe: ["[data-story-frame]", -220, 0] },
    { attr: ["[data-story-page='0']", "data-story-page", null] },
    { attr: ["[data-story-trigger=mia]", "data-seen", ""] },
    { key: "Escape" },
    { absent: "[data-story-viewer]" },
  ],
});
