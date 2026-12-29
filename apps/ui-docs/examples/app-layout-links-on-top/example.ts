import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AppLayout: Links on top",
  summary: 'links="top": the same menu stands in the bar, links without room go into "More".',
  tags: ["app-layout", "layout", "navigation"],
  status: "experimental",
  frame: { height: 516, auto: true, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#app-layout-links-on-top-products" },
    { matches: "#app-layout-links-on-top [data-shell-branch][data-flyout]" },
    { name: ["#app-layout-links-on-top [data-shell-branch][data-flyout] a", "Ovens"] },
    { hover: "#app-layout-links-on-top [data-shell-branch][data-flyout] a" },
  ],
});
