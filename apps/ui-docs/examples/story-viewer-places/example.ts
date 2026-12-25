import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "StoryViewer: Faces in a list",
  summary: "Any button can hold the face. A video stays as long as it is, and what was seen before starts grey.",
  tags: ["story-viewer", "chip"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["[data-story-trigger=ines]", "data-seen", ""] },
    { expect: ["#unseen", "2 new"] },
    { click: "[data-story-trigger=omar]" },
    { matches: "[data-story-viewer] video" },
    { key: "Escape" },
    { absent: "[data-story-viewer]" },
    { expect: ["#unseen", "1 new"] },
  ],
});
