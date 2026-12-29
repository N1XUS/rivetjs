import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AppLayout: Inset dashboard",
  summary: "A dashboard with an inset page: an off-canvas menu, KPIs in the page and a user menu in the footer of the menu.",
  tags: ["app-layout", "layout", "dashboard"],
  status: "experimental",
  frame: { height: 532, auto: true, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "#app-layout-inset-dashboard[data-variant=inset][data-open]" },
    { matches: "#aid-kpis" },
    { click: "#aid-user" },
    { matches: "[role=menu][aria-label=Account]" },
    { key: "Escape" },
    { click: "#aid-trigger" },
    { matches: "#app-layout-inset-dashboard:not([data-open])" },
  ],
});
