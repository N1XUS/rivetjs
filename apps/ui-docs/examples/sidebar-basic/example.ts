import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Sidebar",
  summary: "An app sidebar with a group of menu links next to the page; the trigger and Cmd/Ctrl+B fold it to icons.",
  tags: ["sidebar", "navigation"],
  status: "experimental",
  frame: { height: 420, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "[data-slot=app-layout][data-open]" },
    { click: "#sbb-trigger" },
    { matches: "[data-slot=app-layout]:not([data-open])" },
    { attr: ["#sbb-trigger", "aria-expanded", "false"] },
    { key: "Control+b" },
    { matches: "[data-slot=app-layout][data-open]" },
  ],
});
