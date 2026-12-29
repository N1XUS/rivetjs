import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AppLayout: Your own look",
  summary: "Another ground, squarer cards, higher rows and a mark in the accent colour: a few variables and classes.",
  tags: ["app-layout", "sidebar", "aside", "customization"],
  status: "experimental",
  frame: { height: 460, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [{ attr: ["#acs-home", "aria-current", "page"] }, { click: "#acs-trigger" }, { matches: "#acs:not([data-open])" }],
});
