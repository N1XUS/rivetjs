import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "StoryViewer: Custom Trigger",
  summary: "A count beside our face, a person without a picture, and an icon in place of a face.",
  tags: ["story-viewer", "badge"],
  status: "experimental",
  frame: { height: 640 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-story-trigger=noor]", "2"] },
    { expect: ["[data-story-trigger=paul]", "P"] },
    { click: "[data-story-trigger=news]" },
    { expect: ["[data-slot=story-viewer-caption]", "The pool opens at seven"] },
    { key: "Escape" },
    { absent: "[data-story-viewer]" },
    { attr: ["[data-story-trigger=news]", "data-seen", ""] },
  ],
});
