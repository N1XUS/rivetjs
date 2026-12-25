import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HoldMenu: Usage",
  summary: "A photo that lifts out of the page and offers four actions.",
  tags: ["hold-menu"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#hold-basic", 0, 181, { hold: 700 }] },
    { expect: ["#hold-basic-status", "Shared"] },
    { absent: "[data-hold-layer]" },
    { press: ["#hold-basic", "Enter"] },
    { focused: "[data-hold-item]:nth-child(1)" },
    { key: "End" },
    { focused: "[data-hold-item]:nth-child(4)" },
    { key: "Escape" },
    { focused: "#hold-basic" },
    { contextmenu: "#hold-basic" },
    { click: "[role='menuitem']:has-text('Favourite')" },
    { expect: ["#hold-basic-status", "Added to favourites"] },
  ],
});
