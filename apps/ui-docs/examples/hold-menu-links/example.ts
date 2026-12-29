import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HoldMenu: Links",
  summary: "The picture is a link and one of its actions is, too. A tap follows it, a hold opens the menu.",
  tags: ["hold-menu"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { tap: "#album" },
    { matches: "#album:target" },
    { absent: "[data-hold-layer]" },
    { swipe: ["#album", 0, 0, { hold: 700 }] },
    { attr: ["[data-hold-item]:nth-child(1)", "href", "#map"] },
    { tap: "[role='menuitem']:has-text('Open the map')" },
    { matches: "#map:target" },
    { absent: "[data-hold-layer]" },
  ],
});
