import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AppLayout: Collapsible",
  summary: "defaultOpen={false}: the menu starts as icons with their names beside them; the trigger opens it.",
  tags: ["app-layout", "layout"],
  status: "experimental",
  frame: { height: 516, auto: true, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "#app-layout-collapsible:not([data-open])[data-collapsible=icon]" },
    { click: "#app-layout-collapsible-trigger" },
    { matches: "#app-layout-collapsible[data-open]" },
    { attr: ["#app-layout-collapsible-trigger", "aria-expanded", "true"] },
  ],
});
