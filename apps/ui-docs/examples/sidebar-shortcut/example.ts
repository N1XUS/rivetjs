import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Sidebar: keyboard shortcut",
  summary: "toggleShortcut mod+shift+s replaces Cmd/Ctrl+B; toggleShortcut false turns the shortcut off.",
  tags: ["sidebar", "keyboard"],
  status: "experimental",
  frame: { height: 360, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [
    { key: "Control+Shift+KeyS" },
    { matches: "[data-slot=app-layout]:not([data-open])" },
    { click: "#ssc-home" },
    { key: "Control+b" },
    { matches: "[data-slot=app-layout]:not([data-open])" },
    { key: "Control+Shift+KeyS" },
    { matches: "[data-slot=app-layout][data-open]" },
  ],
});
