import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Sidebar: Contained in a panel",
  summary: "AppLayout contained stays inside its parent (a Card here) instead of the window: the panel sets the height, the sidebar folds to icons inside it.",
  tags: ["sidebar", "card", "navigation"],
  status: "experimental",
  frame: { height: 420, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "#sbc-panel [data-slot=app-layout][data-scroll=contained][data-open]" },
    { click: "#sbc-trigger" },
    { matches: "#sbc-panel [data-slot=app-layout]:not([data-open])" },
    { hover: "#sbc-inbox" },
    { expect: ["[role=tooltip]", "Inbox"] },
    { press: ["#sbc-trigger", "Enter"] },
    { matches: "#sbc-panel [data-slot=app-layout][data-open]" },
  ],
});
