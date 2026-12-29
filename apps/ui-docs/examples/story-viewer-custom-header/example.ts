import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "StoryViewer: Custom Header",
  summary: "The time beside the name, and a button of the app next to Pause.",
  tags: ["story-viewer", "chip"],
  status: "experimental",
  frame: { height: 640 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-story-trigger=mia]" },
    { expect: ["[data-slot=story-viewer-who]", "2 h ago"] },
    { click: "[aria-label='Like']" },
    { attr: ["[aria-label='Like']", "aria-pressed", "true"] },
    { key: "ArrowRight" },
    { expect: ["[data-slot=story-viewer-who]", "Yesterday"] },
    { attr: ["[aria-label='Like']", "aria-pressed", "false"] },
  ],
});
