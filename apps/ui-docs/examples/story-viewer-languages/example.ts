import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "StoryViewer: Other Languages",
  summary: "Every word is yours, also those that are only spoken.",
  tags: ["story-viewer"],
  status: "experimental",
  frame: { height: 640 },
  show: ["src/routes/index.tsx"],
  test: [
    { name: ["[data-story-trigger=mia]", "Story von Mia"] },
    { click: "[data-story-trigger=mia]" },
    { name: ["[data-slot=story-viewer-pause]", "Anhalten"] },
    { click: "[data-slot=story-viewer-pause]" },
    { name: ["[data-slot=story-viewer-pause]", "Weiter"] },
    { name: ["[data-slot=story-viewer-close]", "Schließen"] },
  ],
});
