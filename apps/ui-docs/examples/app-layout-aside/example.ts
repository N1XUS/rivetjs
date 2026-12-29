import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AppLayout: With aside",
  summary: "A panel across from the menu with details of the chosen project. Choose another one: the page and the panel follow.",
  tags: ["app-layout", "layout"],
  status: "experimental",
  frame: { height: 516, auto: true, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "#app-layout-aside[data-aside]" },
    { click: "a[href='#project-2']" },
    { expect: ["#app-layout-aside-heading", "Spring catalogue"] },
    { click: "#app-layout-aside-aside-trigger" },
    { matches: "#app-layout-aside:not([data-aside])" },
    { attr: ["#app-layout-aside-aside-trigger", "aria-expanded", "false"] },
  ],
});
