import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "StoryViewer: Poll",
  summary: "A vote shows at once and stops the clock, so that the answer can be read. The button goes on.",
  tags: ["story-viewer", "button"],
  status: "experimental",
  frame: { height: 640 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-story-trigger=lunch]" },
    { click: "button:has-text('Ramen')" },
    { expect: ["[data-story-picture][data-current]", "Ramen5"] },
    { attr: ["[data-slot=story-viewer-pause]", "aria-label", "Go on"] },
    { click: "button:has-text('What else?')" },
    { expect: ["[data-story-picture][data-current]", "Friday, 12:30"] },
  ],
});
