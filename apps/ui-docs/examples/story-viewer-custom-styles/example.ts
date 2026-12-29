import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "StoryViewer: Tailwind CSS",
  summary: "Square faces with an orange ring, a frame with a thin line.",
  tags: ["story-viewer"],
  status: "experimental",
  frame: { height: 640 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "[data-story-trigger=mia]" }, { matches: "[data-story-frame].border-white" }],
});
