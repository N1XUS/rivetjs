import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HoldMenu: Photo album",
  summary: "Favourite, share or delete a photo from its own menu; a deleted photo leaves, the others close the gap, a toast brings it back.",
  tags: ["hold-menu", "toast"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { longpress: ["#photo-dunes", 800] },
    { click: "[role='menuitem']:has-text('Favourite')" },
    { attr: ["#photo-dunes [data-favourite]", "aria-label", "Favourite"] },
    { absent: "[data-hold-layer]" },
    { swipe: ["#photo-pine", 0, 30, { hold: 700 }] },
    { matches: "[data-hold-layer][data-open]" },
    { tap: "[role='menuitem']:has-text('Delete')" },
    { absent: "#photo-pine" },
    { expect: ["#album-count", "8 photos"] },
    { click: "[data-slot='toast-region'] button:has-text('Undo')" },
    { matches: "#photo-pine" },
    { expect: ["#album-count", "9 photos"] },
  ],
});
