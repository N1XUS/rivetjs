import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AppLayout: Aside shortcut",
  summary: 'asideToggleShortcut="mod+shift+e" toggles the aside from the keyboard (off by default).',
  tags: ["app-layout", "layout"],
  status: "experimental",
  frame: { height: 516, auto: true, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [
    { key: "Control+Shift+KeyE" },
    { matches: "#app-layout-aside-shortcut:not([data-aside])" },
    { attr: ["#app-layout-aside-shortcut-aside-trigger", "aria-expanded", "false"] },
  ],
});
