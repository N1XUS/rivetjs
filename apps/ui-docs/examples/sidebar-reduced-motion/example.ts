import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Sidebar: reduced motion",
  summary: "reduceMotion on AppLayout: folding, sub menus, pages and the menu of a phone change without a way.",
  tags: ["sidebar", "motion", "a11y"],
  status: "experimental",
  frame: { height: 360, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "[data-slot=app-layout][data-reduce-motion]" },
    { click: "#srm-files" },
    { attr: ["#srm-files", "aria-expanded", "true"] },
    { click: "#srm-trigger" },
    { matches: "[data-slot=app-layout]:not([data-open])" },
  ],
});
