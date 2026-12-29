import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Sidebar: collapsible to icons",
  summary: 'collapsible="icon" (the default) folds the menu to its icons; the name of a row comes out beside its icon while the menu is folded.',
  tags: ["sidebar", "navigation", "flyout"],
  status: "experimental",
  frame: { height: 420, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#sbi-trigger" },
    { matches: "[data-slot=app-layout][data-collapsible=icon]:not([data-open])" },
    { hover: "#sbi-inbox" },
    { expect: ["[role=tooltip]", "Inbox"] },
    { click: "#sbi-trigger" },
    { matches: "[data-slot=app-layout][data-open]" },
  ],
});
