import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "StoryViewer: Controlled",
  summary: "A button outside opens a story, and the signal follows the person in sight.",
  tags: ["story-viewer", "button"],
  status: "experimental",
  frame: { height: 640 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#open-kai" },
    { attr: ["[data-story-frame]", "aria-label", "Kai's story"] },
    { key: "ArrowRight" },
    { attr: ["[data-story-frame]", "aria-label", "Noor's story"] },
    { expect: ["#open", "Open: noor"] },
    { key: "Escape" },
    { expect: ["#open", "No story open"] },
  ],
});
