import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AppLayout: Toolbar and status",
  summary: "AppLayout.Toolbar is a row above the page, AppLayout.Status a line below it; both stay while the page scrolls.",
  tags: ["app-layout", "layout"],
  status: "experimental",
  frame: { height: 598, auto: true, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[data-slot=app-layout-toolbar]", "Filters: active projects"] }, { expect: ["[data-slot=app-layout-status]", "Last synced a minute ago"] }],
});
