import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AppLayout: Off-canvas",
  summary: 'collapsible="offcanvas": the menu slides out completely.',
  tags: ["app-layout", "layout"],
  status: "experimental",
  frame: { height: 516, auto: true, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#app-layout-offcanvas-trigger" },
    { matches: "#app-layout-offcanvas[data-collapsible=offcanvas]:not([data-open])" },
    { attr: ["#app-layout-offcanvas-trigger", "aria-expanded", "false"] },
  ],
});
