import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Sidebar: right side",
  summary: 'side="right" and variant="cards" on AppLayout; the trigger stands at the end of the bar.',
  tags: ["sidebar", "layout"],
  status: "experimental",
  frame: { height: 360, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["[data-slot=app-layout]", "data-side", "right"] },
    { attr: ["[data-slot=app-layout]", "data-variant", "cards"] },
    { click: "#sr-trigger" },
    { matches: "[data-slot=app-layout]:not([data-open])" },
  ],
});
