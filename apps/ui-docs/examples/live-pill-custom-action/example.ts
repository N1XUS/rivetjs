import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "LivePill: Links",
  summary: "The small pill is a link as a whole. In the large one an action is a link, and a button of the app closes it.",
  tags: ["live-pill"],
  status: "experimental",
  frame: { height: 240 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["[data-scene-name='small'] [data-scene-press]", "href", "#ride"] },
    { click: "#more" },
    { attr: ["#ride-pill", "data-scene", "open"] },
    { attr: ["#map", "href", "#map"] },
    { click: "#less" },
    { attr: ["#ride-pill", "data-scene", "small"] },
  ],
});
