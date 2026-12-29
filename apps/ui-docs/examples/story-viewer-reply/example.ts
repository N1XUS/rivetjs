import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "StoryViewer: Reply",
  summary: "The clock stands while you write. A tap on the picture puts the keyboard away, the next one goes on.",
  tags: ["story-viewer", "input", "button"],
  status: "experimental",
  frame: { height: 640 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-story-trigger=mia]" },
    { fill: ["input[aria-label='Reply to Mia']", "Take me with you"] },
    { key: "Enter" },
    { expect: ["#sent", "You to Mia: Take me with you"] },
    { absent: "[data-story-viewer]" },
    { click: "[data-story-trigger=noor]" },
    { matches: "input[aria-label='Reply to Noor']" },
  ],
});
