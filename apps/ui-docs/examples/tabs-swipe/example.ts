import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Tabs: Swipe",
  summary: "Contents of different heights: press a tab, pull the mark, or swipe the content on a touch screen.",
  tags: ["tabs", "touch"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["[role=tabpanel]", -260, 10] },
    { matches: "[role=tab][data-key=sat][aria-selected=true]" },
    { expect: ["[role=tabpanel]", "Livraria Lello"] },
    { swipe: ["[role=tab][data-key=sat]", 110, 0] },
    { matches: "[role=tab][data-key=sun][aria-selected=true]" },
    { click: "[role=tab][data-key=fri]" },
    { expect: ["[role=tabpanel]", "Train to Porto"] },
  ],
});
