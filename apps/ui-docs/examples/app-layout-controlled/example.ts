import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AppLayout: Controlled",
  summary: "open / asideOpen as two-way signals, driven from outside the layout and by useAppLayout() inside it.",
  tags: ["app-layout", "layout"],
  status: "experimental",
  frame: { height: 516, auto: true, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#app-layout-controlled-sidebar" },
    { matches: "#app-layout-controlled:not([data-open])" },
    { expect: ["#app-layout-controlled-sidebar", "Expand"] },
    { click: "#app-layout-controlled-hook" },
    { matches: "#app-layout-controlled:not([data-aside])" },
    { expect: ["#app-layout-controlled-hook", "Show details"] },
  ],
});
