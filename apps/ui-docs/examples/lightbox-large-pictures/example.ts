import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Lightbox: Small and large pictures",
  summary:
    "The page loads small files only. A press opens the small picture at once, the large file is loaded and laid over it, then the ones next to it. A broken one keeps its small picture.",
  tags: ["lightbox", "images", "loading"],
  status: "experimental",
  frame: { height: "md" },
  show: ["src/routes/index.tsx"],
  test: [
    { absent: "[data-lightbox-slide]" },
    { click: "#photo-1" },
    { attr: ["[data-lightbox-slide][data-current] img", "alt", "Avocado"] },
    { expect: ["[data-lightbox-counter]", "2 / 6"] },
    { click: "[data-action=next]" },
    { expect: ["[data-lightbox-counter]", "3 / 6"] },
    { click: "[data-action=close]" },
    { absent: "[role=dialog]" },
    { focused: "#photo-2" },
  ],
});
