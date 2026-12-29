import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Sidebar: resizable",
  summary:
    "Sidebar resizable lets a hand pull the edge between minWidth and maxWidth; pulled further it folds. The edge takes the arrow keys, Home, End and Enter, and a double-click brings the usual width back. AppLayout has the width: menuWidth and onMenuWidthChange.",
  tags: ["sidebar", "navigation", "layout"],
  status: "experimental",
  frame: { height: 420, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["[data-shell-edge=menu]", "aria-valuemin", "192"] },
    { press: ["[data-shell-edge=menu]", "End"] },
    { attr: ["[data-shell-edge=menu]", "aria-valuenow", "384"] },
    { expect: ["#sbr-width", "384px"] },
    { press: ["[data-shell-edge=menu]", "Enter"] },
    { matches: "[data-slot=app-layout][data-collapsible=icon]:not([data-open])" },
    { press: ["[data-shell-edge=menu]", "Enter"] },
    { matches: "[data-slot=app-layout][data-open]" },
  ],
});
