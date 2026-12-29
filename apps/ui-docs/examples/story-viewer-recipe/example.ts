import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "StoryViewer: Your own pages",
  summary: "A recipe, one step a page. Each page is drawn by the app and stays as long as it needs.",
  tags: ["story-viewer", "card"],
  status: "experimental",
  frame: { height: 640 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#cook" },
    { expect: ["[data-story-picture][data-current]", "Wash the oranges"] },
    { click: "[data-slot=story-viewer-pause]" },
    { key: "ArrowRight" },
    { expect: ["[data-story-picture][data-current]", "Peel and slice"] },
    { key: "ArrowLeft" },
    { expect: ["[data-story-picture][data-current]", "Wash the oranges"] },
    { click: "[data-slot=story-viewer-close]" },
    { absent: "[data-story-viewer]" },
    { focused: "#cook" },
  ],
});
