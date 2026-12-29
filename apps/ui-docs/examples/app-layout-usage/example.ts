import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AppLayout: Usage",
  summary: "Menu, sticky bar and page; the trigger (or Cmd/Ctrl+B) folds the menu to icons.",
  tags: ["app-layout", "layout"],
  status: "experimental",
  frame: { height: 516, auto: true, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "#app-layout-usage[data-open]" },
    { click: "#app-layout-usage-trigger" },
    { matches: "#app-layout-usage[data-collapsible=icon]:not([data-open])" },
    { attr: ["#app-layout-usage-trigger", "aria-expanded", "false"] },
  ],
});
