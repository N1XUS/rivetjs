import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Lightbox: Basic",
  summary:
    "A photo grows out of its thumbnail, and the large file is loaded then. Arrows, a swipe or the keyboard move on; it closes into the thumbnail of the photo shown last.",
  tags: ["lightbox", "images", "modal"],
  status: "experimental",
  frame: { height: "md" },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#thumb-1" },
    { matches: "[role=dialog]" },
    { attr: ["[data-lightbox-slide][data-current] img", "alt", "Avocado half on pink"] },
    { click: "[data-action=next]" },
    { attr: ["[data-lightbox-slide][data-current] img", "alt", "Two cherries on mint"] },
    { key: "Escape" },
    { absent: "[role=dialog]" },
    { focused: "#thumb-2" },
  ],
});
