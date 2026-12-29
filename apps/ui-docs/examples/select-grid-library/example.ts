import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SelectGrid: Photo library",
  summary: "Sixty photos: sweep to select, act on them from the bar, undo from the toast.",
  tags: ["select-grid", "action-bar", "toast"],
  status: "experimental",
  frame: { height: 640 },
  show: ["src/routes/index.tsx", "src/photos.ts"],
  test: [
    { swipe: ["[data-key='photo-1']", 180, 0] },
    { attr: ["[data-key='photo-2']", "aria-pressed", "true"] },
    { matches: ".action-bar[data-open='true']" },
    { click: "button:has-text('Favourite')" },
    { matches: "[data-key='photo-2'] [aria-label='Favourite']" },
    { absent: "[data-select-item][aria-pressed='true']" },
    { swipe: ["[data-key='photo-5']", 0, 100, { hold: 500 }] },
    { expect: ["#library-count", "2 selected"] },
    { click: "button:has-text('Delete')" },
    { absent: "[data-key='photo-5']" },
    { expect: ["#library-total", "58 photos"] },
    { click: "[data-slot='toast-region'] button:has-text('Undo')" },
    { matches: "[data-key='photo-5']" },
    { expect: ["#library-total", "60 photos"] },
  ],
});
