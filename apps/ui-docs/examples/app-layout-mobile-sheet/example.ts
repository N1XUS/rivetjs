import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AppLayout: Mobile sheet",
  summary: "Below 1024px the aside lies over the page as a sheet; a container query shows a line only there.",
  tags: ["app-layout", "layout"],
  status: "experimental",
  frame: { height: 516, auto: true, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [
    { viewport: [390, 740] },
    { absent: "#app-layout-mobile-sheet[data-phone-aside]" },
    { click: "#app-layout-mobile-sheet-aside-trigger" },
    { matches: "#app-layout-mobile-sheet[data-phone-aside]" },
    { attr: ["#app-layout-mobile-sheet-aside-trigger", "aria-expanded", "true"] },
    { key: "Escape" },
    { absent: "#app-layout-mobile-sheet[data-phone-aside]" },
  ],
});
