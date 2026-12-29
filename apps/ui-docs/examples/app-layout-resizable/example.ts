import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AppLayout: Resizable",
  summary:
    "resizable on Sidebar and Aside: drag the edge of a panel, double-click it for the usual width, or focus it and use the arrow keys, Home, End and Enter.",
  tags: ["app-layout", "layout"],
  status: "experimental",
  frame: { height: 516, auto: true, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["[data-shell-edge=menu]", "aria-valuenow", "240"] },
    { press: ["[data-shell-edge=menu]", "Home"] },
    { attr: ["[data-shell-edge=menu]", "aria-valuenow", "176"] },
    { dblclick: "[data-shell-edge=menu]" },
    { attr: ["[data-shell-edge=menu]", "aria-valuenow", "240"] },
    { press: ["[data-shell-edge=menu]", "Enter"] },
    { matches: "#app-layout-resizable:not([data-open])" },
    { press: ["[data-shell-edge=aside]", "End"] },
    { attr: ["[data-shell-edge=aside]", "aria-valuenow", "340"] },
  ],
});
